"""Bounded automatic generations on one GitHub worker. Never publish a controller."""
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import time

spec = importlib.util.spec_from_file_location("report", Path(__file__).with_name("ana-circuit-report.py"))
report = importlib.util.module_from_spec(spec)
spec.loader.exec_module(report)


def rank(r, reference):
    # Keep a population exploring speed even if no policy clears the release
    # criteria. Charge failed holds, missed steps and excess acceleration.
    return (r["falls"], r["t5"] + 0.15*r["t35"] + 6*(8*r["n"]-r["total"])
            + 800*max(0, r["acc"]-reference["acc"])
            + 5000*max(0, reference["extent"]-0.002-r["extent"]))


def target(r, reference):
    return (not r["falls"] and r["t5"] <= 250 and r["t35"] <= reference["t35"]
            and r["acc"] <= reference["acc"] and r["wrist"] <= reference["wrist"]+1
            and r["extent"] >= reference["extent"]-0.002
            and r["recovered"] == 2*r["n"]
            and all(x >= y for x, y in zip(r["passed"], reference["passed"])))


def train(out, worker, minutes, start):
    deadline = time.monotonic() + minutes*60
    exe = "./target/release/flow3"
    # Different workers and dispatches sample different training cases. The
    # paired selection set is common to the whole dispatch, never the test set.
    offset = (int(os.environ.get("GITHUB_RUN_NUMBER", 0)) % 10000)*50000 + 2000000
    selection, unseen = offset+30000, offset+40000
    penalty = [18, 30, 46][(worker-1) % 3]

    def run(args, path):
        with path.open("w") as f:
            subprocess.run([exe, *map(str, args)], stdout=f, check=True,
                           timeout=max(1, deadline-time.monotonic()))

    def evaluate(name, policy, first, n):
        path = out / (name+".txt")
        run([policy, n, first, 0, "circuit"], path)
        cases = report.read(path)
        if {c[0] for c in cases} != set(range(first, first+n)) or len(cases) != n:
            raise ValueError("incomplete evaluation")
        result = report.summarize(cases)
        print(name, json.dumps(result), flush=True)
        return result

    ref = evaluate("reference", "current", selection, 24)
    best = evaluate("start", start, selection, 24)
    checkpoint = out / "best.json"
    checkpoint.write_bytes(start.read_bytes())
    history = []
    state = dict(offset=offset, worker=worker, penalty=penalty, passed=False,
                 reference=ref, best=best, history=history)

    def save():
        state["best"] = best
        (out / "state.json").write_text(json.dumps(state, indent=2)+"\n")

    save()
    for cycle in range(1, 9):
        policy = out / f"policy-{cycle}.json"
        try:
            run(["practice", 24, offset+worker*1000+cycle*100, checkpoint, penalty], policy)
            score = evaluate(f"selection-{cycle}", policy, selection, 24)
            improved = rank(score, ref) < rank(best, ref)
            history.append(dict(cycle=cycle, score=score, improved=improved))
            if improved:
                checkpoint.write_bytes(policy.read_bytes())
                best = score
            save()
            if target(best, ref):
                break
        except subprocess.TimeoutExpired:
            print("Time budget reached. Keeping completed evaluations only.")
            break
    # Only the winner is tested on the fresh set. Never fit on confirmation.
    if time.monotonic() < deadline:
        try:
            control = evaluate("confirm-reference", "current", unseen, 48)
            final = evaluate("confirm-best", checkpoint, unseen, 48)
            state.update(confirmation=final, confirmation_reference=control,
                         passed=target(best, ref) and target(final, control))
        except subprocess.TimeoutExpired:
            print("Confirmation incomplete. Hold for review.")
    save()


if __name__ == "__main__":
    train(Path(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), Path(sys.argv[4]))
