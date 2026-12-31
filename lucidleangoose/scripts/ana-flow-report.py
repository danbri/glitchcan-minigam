"""Compare flow3 tables with the same seeds, loads, challenge and hold rules."""
import csv
import statistics as stats
import sys
from pathlib import Path


def read(path):
    with open(path) as file:
        rows = list(csv.DictReader(file, delimiter=" "))
    if not rows:
        raise ValueError(f"Empty table {path}")
    cases = {}
    for row in rows:
        key = tuple(row[k] for k in ("seed", "kg", "level", "sensed"))
        cases.setdefault(key, []).append(int(row["kind"]))
    if not all(sorted(kinds) in ([-1], [0, 1, 2]) for kinds in cases.values()):
        raise ValueError(f"Incomplete flow in {path}")
    return cases.keys(), rows


def summarize(rows):
    def values(field):
        return [float(row[field]) for row in rows]

    # A fall costs all three reps. Never compute a faster time by dropping one.
    falls = int(sum(values("fall")))
    result = dict(passed=int(sum(values("pass"))), falls=falls)
    if falls:
        return result
    return dict(**result, fast=sum(x <= 60 for x in values("start_ticks")),
                start_ms=stats.median(values("start_ticks")) * 1000 / 240,
                reach_ms=stats.median(values("reach_ticks")) * 1000 / 240,
                extent=stats.mean(values("extent_m")), minimum=min(values("extent_m")),
                wrist=max(values("wrist_deg")), drift=max(values("drift_m")),
                acc=stats.mean(values("acc_rms")))


def eligible(base, test):
    return (not test["falls"] and test["passed"] >= base["passed"]
            and test["start_ms"] < base["start_ms"] and test["reach_ms"] < base["reach_ms"]
            and test["acc"] <= base["acc"] and test["extent"] >= base["extent"] - 0.002
            and test["minimum"] >= 0.48 and test["wrist"] <= base["wrist"] + 1
            and test["drift"] <= base["drift"] + 0.002)


def main(paths):
    ref, rows = read(paths[0])
    base = summarize(rows)
    if base["falls"]:
        raise ValueError("Inspect baseline falls before comparing response")
    print(f"{len(ref)} flows, {len(ref)*3} repetitions per policy")
    for path in paths:
        keys, rows = read(path)
        if keys != ref:
            raise ValueError(f"Unpaired conditions in {path}")
        result = summarize(rows)
        label = "base" if path == paths[0] else "eligible" if eligible(base, result) else "hold"
        print(label, Path(path), " ".join(f"{k}={v:.5g}" for k, v in result.items()))


if __name__ == "__main__":
    main(sys.argv[1:])
