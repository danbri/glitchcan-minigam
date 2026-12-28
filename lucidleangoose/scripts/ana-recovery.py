"""Choose on the common comparison set. Only the winner sees the final tests."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import math
import os
import statistics as st
import subprocess
import sys

SOLVER = 'rummage/target/release/react3'
LIVE = Path('src/engine/ana/react.json')


def table(path, count, first, pairs=True):
    rows = [list(map(float, line.split())) for line in path.read_text().splitlines()]
    assert len(rows) == count * 4
    expected = {(seed, side, bit) for seed in range(first, first + count)
                for side in range(2) for bit in range(2)}
    for row in rows:
        assert len(row) == (13 if pairs else 12) and all(map(math.isfinite, row))
        if not pairs:
            assert row[2] == (row[0] - first) % 4
        expected.remove((row[0], row[1], row[2 if pairs else 3]))
    assert not expected
    return rows


def select(root, count=8, first=510000):
    ranking = []
    for path in root.glob('seed-*/selection.txt'):
        rows = table(path, count, first)
        weights = json.loads((path.parent / 'policy.json').read_text())
        assert len(weights) == 12 and all(map(math.isfinite, weights))
        ranking.append((sum(r[-1] for r in rows), st.mean(r[3] for r in rows), path.parent.name))
    ranking.sort()
    (root / 'ranking.json').write_text(json.dumps(ranking, indent=2))
    return root / ranking[0][2] / 'policy.json'


def evaluate(out, policy, first, n=24, grip='validation'):
    out.mkdir(exist_ok=True)
    def run(name, command, env=None):
        with (out / name).open('w') as f:
            subprocess.run(command, check=True, stdout=f, env=env, timeout=480)

    with ThreadPoolExecutor(1) as pool:
        check = pool.submit(run, 'grip.json',
                            ['node', 'scripts/ana-grip-eval.mjs', grip,
                             'docs/studies/rummage/people-policy.bin'],
                            dict(os.environ, REACT_POLICY=str(policy)))
        run('pairs.txt', [SOLVER, 'pairs', str(n), str(first), policy])
        run('single.txt', [SOLVER, policy, str(n), str(first+1000)])
        check.result()
    pairs = table(out / 'pairs.txt', n, first)
    singles = table(out / 'single.txt', n, first+1000, False)
    visible = [r for r in singles if not r[3]]
    same = [r for r in pairs if not r[2]]
    switch = [r for r in pairs if r[2]]
    bin_test = json.loads((out / 'grip.json').read_text())
    assert bin_test['count'] == (8 if grip == 'validation' else 4)
    assert bin_test['means']['responses'] > 0
    # Keep missed events at the deadline (136 ticks) when computing medians.
    return {
        'repeat_ms': st.median(r[5] for r in same)/0.24,
        'switch_ms': st.median(r[5] for r in switch)/0.24,
        'repeat_fast': sum(r[5] <= 60 for r in same),
        'repeat_cm': st.mean(r[7] for r in same)*100,
        'switch_cm': st.mean(r[7] for r in switch)*100,
        'carry_cm': st.mean(r[8] for r in same)*100,
        'wrist_deg': max(r[9] for r in pairs),
        'accel_rms': st.mean(r[10] for r in pairs),
        'misses': sum(r[4] >= 136 or r[5] >= 136 for r in pairs),
        'falls': sum(r[-1] for r in pairs+singles) + bin_test['totals']['fall'],
        'masked_motion': sum(r[7] > 0 or r[6] != 999 for r in singles if r[3]),
        'single_fast': sum(r[6] <= 60 for r in visible),
        'single_hits': sum(r[7] > 0.05 for r in visible),
        'single_wrist_deg': max(r[9] for r in visible),
        'grips': bin_test['totals']['grip'],
        'lifts': bin_test['totals']['lift'],
        'retained_3s': bin_test['totals']['retained'],
        'mean_longest_grip_s': bin_test['means']['longestSec'],
    }


def review(b, c):
    checks = {
        'repeat target': c['repeat_ms'] <= 250 and c['repeat_ms'] < b['repeat_ms'],
        'switch timing': c['switch_ms'] <= b['switch_ms'] + 1000/240,
        'recovery': c['carry_cm'] < b['carry_cm'],
        'reach': c['repeat_cm'] >= b['repeat_cm'] and c['switch_cm'] >= .98*b['switch_cm'],
        'all cues and balance': c['misses'] == c['falls'] == c['masked_motion'] == 0,
        'wrist': all(c[k] <= min(18, b[k] + .25) for k in ['wrist_deg', 'single_wrist_deg']),
        'smoothness': c['accel_rms'] <= b['accel_rms']*1.05,
        'other exercises': c['single_hits'] >= b['single_hits'] and c['single_fast'] >= b['single_fast'],
        'grip': all(c[k] >= b[k] for k in ['grips', 'lifts', 'retained_3s', 'mean_longest_grip_s']),
        'retention demonstrated': c['retained_3s'] > 0,
    }
    return [name for name, passed in checks.items() if not passed]


def main(root, first):
    winner = select(root)
    b = evaluate(root / 'baseline', LIVE, first)
    c = evaluate(root / 'candidate', winner, first)
    failed = review(b, c)
    decision = 'HOLD' if failed else 'PASS FOR REVIEW'
    lines = [f'# {decision} · {winner.parent.name}', '',
             'Failed checks — ' + (', '.join(failed) or 'none'), '',
             '48 same-arm pairs, 48 switches, 48 single cues plus masked controls, 8 Bin trials with lights.',
             '', '| Measure | Live | Candidate |', '|---|---:|---:|']
    lines += [f'| {k} | {b[k]:.3f} | {c[k]:.3f} |' for k in b]
    report = '\n'.join(lines) + '\n'
    (root / 'report.md').write_text(report)
    print(report)
    if 'GITHUB_STEP_SUMMARY' in os.environ:
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            f.write(report)


if __name__ == '__main__':
    main(Path(sys.argv[1]).resolve(), int(sys.argv[2]))
