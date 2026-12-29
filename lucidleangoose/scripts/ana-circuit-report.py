"""Compare matched flow3 circuit tables, counting terminated circuits as failures."""
import csv
import math
import statistics as stats
import sys
from collections import defaultdict
from pathlib import Path


def read(path):
    cases = defaultdict(list)
    with open(path) as f:
        for row in csv.DictReader(f, delimiter=" "):
            data = {k: float(v) for k, v in row.items()}
            if not all(map(math.isfinite, data.values())):
                raise ValueError(f"Non-finite output in {path}")
            cases[tuple(data[k] for k in ("seed", "kg", "level", "sensed"))].append(data)
    if not cases:
        raise ValueError(f"Empty table {path}")
    for rows in cases.values():
        ids = [r["kind"] for r in rows]
        if ids != ([-1] if rows[0]["fall"] else list(range(8))):
            raise ValueError(f"Missing, duplicate or unordered stages in {path}")
    return cases


def summarize(cases):
    rows = [r for group in cases.values() for r in group]
    falls = int(sum(r["fall"] for r in rows))
    by_kind = [[r for r in rows if r["kind"] == k] for k in range(8)]
    lifts = sum(by_kind[:3], [])
    moves = sum(by_kind[3:5], [])
    passed = [int(sum(r["pass"] for r in group)) for group in by_kind]
    # Give every missing response the 3 s timeout. Report posture and RMS
    # only for completed circuits, and always print the number terminated.
    def median_ms(items, key, per):
        return stats.median([r[key] or 720 for r in items] + [720]*per*falls)*1000/240

    return dict(n=len(cases), falls=falls, passed=passed, total=sum(passed),
                t5=median_ms(lifts, "start_ticks", 3), t35=median_ms(lifts, "reach_ticks", 3),
                fast=sum(r["start_ticks"] <= 60 and r["pass"] == 1 for r in lifts),
                acc=stats.mean(r["acc_rms"] for r in lifts) if lifts else math.inf,
                extent=stats.mean(r["extent_m"] for r in lifts) if lifts else 0,
                wrist=max((r["wrist_deg"] for r in lifts + moves), default=math.inf),
                recovery=median_ms(moves, "recovery_ticks", 2),
                recovered=sum(0 < r["recovery_ticks"] <= 288 for r in moves),
                distance=stats.mean(r["progress_m"] for r in by_kind[7]) if lifts else 0)


def main(paths):
    keys = None
    for path in paths:
        cases = read(path)
        if keys is None:
            keys = cases.keys()
            print(f"{len(keys)} circuits. Pass counts in order: star, reach, chair, right, left, dance, box, walk.")
        if keys != cases.keys():
            raise ValueError(f"Unpaired test conditions in {path}")
        r = summarize(cases)
        print(f"{Path(path).parent.name}/{Path(path).name}", r["passed"],
              " ".join(f"{k}={v:.5g}" for k, v in r.items() if k not in ("passed", "n")))


if __name__ == "__main__":
    main(sys.argv[1:])
