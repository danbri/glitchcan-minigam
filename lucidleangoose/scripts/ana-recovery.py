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
LIVE = Path(__file__).resolve().parents[1] / 'src/engine/ana/react.json'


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


def checked(p):
    assert len(p) in (12, 18, 20, 21) and all(math.isfinite(x) and abs(x) < 100 for x in p)
    assert 0 < p[10] < 1 and 0 < p[11] < 1
    if len(p) < 20:
        p = p + [0.] * (18 - len(p)) + [0., .5]
    p = p + [0.] * (21 - len(p))
    assert p[18] >= 0 and 0 <= p[19] <= 1 and 0 <= p[20] <= 1
    return p


def start(source, seed, out):
    carry = json.loads(source.read_text())
    assert not carry.get('pass')
    parents = [checked(p) for p in carry['parents']]
    cycle = carry['cycle']
    live = checked(json.loads(LIVE.read_text()))
    # Keep independent explorers near the original, plus mixed and local searches.
    parent = parents[((seed-1)//2) % len(parents)]
    if seed % 5 == 0:
        parent = live
    elif seed % 4 == 0:
        parent = [(a+b)/2 for a, b in zip(parent, live)]
    # Explore brightness compression at several strengths. Independent workers
    # also keep each incumbent's exact response as a warm start.
    if seed % 3 == 2:
        parent[18] = [4., 12., 24.][(seed + cycle + seed//3) % 3]
        parent[19] = [.42, .52, .62][(cycle + seed//3) % 3]
    # The Bin scenes select tactile gain across workers. Free reaches
    # supply little contact information, so do not fit it to unloaded arms.
    if seed % 2 == 0:
        parent[20] = [0., .25, .5, .75, 1., .9, .6][(cycle + seed//2) % 7]
    caution = [0.45, 0.85, 1.25, 2.0][(seed+cycle) % 4]
    scale = [0.25, 0.5, 0.8, 1.0, 1.25][(seed+cycle) % 5]
    (out / 'start.json').write_text(json.dumps(parent))
    (out / 'search.txt').write_text(f'{caution} {scale}\n')


def summary(rows):
    repeats = [r for r in rows if not r[2]]
    switches = [r for r in rows if r[2]]
    return dict(
        repeat=st.median(r[5] for r in repeats),
        switch=st.median(r[5] for r in switches),
        extent=st.mean(r[7] for r in switches),
        rise=st.mean(r[7] for r in repeats),
        carry=st.mean(r[8] for r in repeats),
        accel=st.mean(r[10] for r in rows),
        bend=max(r[9] for r in rows),
        wrong=st.mean(r[11] for r in rows),
        misses=sum(r[4] >= 136 or r[5] >= 136 or r[-1] for r in rows),
    )


def penalty(b, c):
    # Quantities in ticks, metres, m/s² and degrees. Never use holdout scores
    # for ranking. A stationary response is an explicit miss.
    return (1000*c['misses'] + max(0, c['repeat']-59) + .08*c['repeat']
            + 1.5*max(0, c['switch']-b['switch'])
            + 320*max(0, b['extent']-c['extent']) + 180*max(0, b['rise']-c['rise'])
            + 40*max(0, c['accel']/b['accel']-1.02)
            + 8*max(0, c['bend']-b['bend']-.1)
            + 50*c['wrong'] + 8*c['carry'])


def exercise_stats(rows):
    visible = [r for r in rows if not r[3]]
    return dict(hits=[sum(r[2] == i and r[7] > .05 for r in visible) for i in range(4)],
                fast=sum(r[6] <= 60 for r in visible),
                bend=max(r[9] for r in visible),
                falls=sum(r[-1] for r in rows),
                masked=sum(r[3] and (r[7] > 0 or r[6] != 999) for r in rows))


def exercise_penalty(b, c):
    return (1000*(c['falls']+c['masked'])
            + .8*sum(max(0, before-after) for before, after in zip(b['hits'], c['hits']))
            + .5*max(0, b['fast']-c['fast']) + 3*max(0, c['bend']-b['bend']-.1))


def interruption(data):
    assert data['split'] == 'interruption'
    assert [(r['seed'], r['rim'], r['junk']) for r in data['rows']] == [
        (2326108206, .71, 0), (2734720206, .71, 0)]
    return sum(bool(r['responses'] and r['retained'] and not r['fall']) for r in data['rows'])


def touch_rank(data):
    # On ties prefer sustained grasp with quiet hands. Cap duration credit
    # so an exceptionally long hold cannot compensate for a dropped core.
    rows = data['rows']
    return (sum(r['fall'] for r in rows), -interruption(data),
            -sum(min(6., r['longestSec']) for r in rows),
            sum(r['oddDigits'] + r['wrist45'] + .05*r['accRms'] for r in rows))


def fit_touch(out):
    """Compare grip responses on the same reach before scoring free movement."""
    initial = checked(json.loads((out / 'policy.json').read_text()))
    folder = out / 'touch'
    folder.mkdir(exist_ok=True)
    gains = list(dict.fromkeys([initial[20], 0., .35, .7, 1.]))

    def measure(item):
        i, gain = item
        weights = initial[:20] + [gain]
        model = folder / f'gain-{i}.json'
        model.write_text(json.dumps(weights))
        trial = folder / f'trial-{i}.json'
        with trial.open('w') as f:
            subprocess.run(['node', 'scripts/ana-grip-eval.mjs', 'interruption',
                            'docs/studies/rummage/people-policy.bin'],
                           stdout=f, env=dict(os.environ, REACT_POLICY=str(model)),
                           check=True, timeout=180)
        return weights, json.loads(trial.read_text())

    with ThreadPoolExecutor(3) as pool:
        results = list(pool.map(measure, enumerate(gains)))
    weights, data = min(results, key=lambda pair: touch_rank(pair[1]))
    (out / 'policy.json').write_text(json.dumps(weights))
    (out / 'interruption.json').write_text(json.dumps(data))


def series_penalty(b, c):
    if c is None:
        return 1000.
    return (1000*c['misses'] + .16*max(0, c['repeat_ms']-245)
            + .10*max(0, c['switch_ms']-b['switch_ms'])
            + 2*max(0, b['switch_cm']-c['switch_cm'])
            + 2*max(0, b['repeat_cm']-c['repeat_cm'])
            + 6*max(0, c['wrist_deg']-b['wrist_deg']-.1)
            + 32*max(0, c['peak_accel_3d']/b['peak_accel_3d']-1.02)
            + 32*max(0, c['rms_accel_3d']/b['rms_accel_3d']-1.02))


def select(root, count=8, first=510000):
    baseline = root / 'reference.txt'
    with baseline.open('w') as f:
        subprocess.run([SOLVER, 'pairs', str(count), str(first), LIVE],
                       stdout=f, check=True, timeout=240)
    ref = summary(table(baseline, count, first))
    # Disjoint from training and both final sets. Avoid choosing a faster
    # standing policy solely because it sacrifices the other exercises.
    activities = root / 'exercises-live.txt'
    with activities.open('w') as f:
        subprocess.run([SOLVER, LIVE, '16', '530000'], stdout=f, check=True, timeout=240)
    baseline_tasks = exercise_stats(table(activities, 16, 530000, False))
    series = root / 'series-live.jsonl'
    with series.open('w') as f:
        subprocess.run(['node', 'scripts/ana-reactions.mjs', LIVE, '530101'],
                       stdout=f, check=True, timeout=240)
    baseline_series = series_stats(series)
    assert baseline_series
    ranking = []
    for path in root.glob('seed-*/selection.txt'):
        stats = summary(table(path, count, first))
        weights = checked(json.loads((path.parent / 'policy.json').read_text()))
        tasks = exercise_stats(table(path.parent/'exercises.txt', 16, 530000, False))
        held = interruption(json.loads((path.parent/'interruption.json').read_text()))
        series = series_stats(path.parent / 'series.jsonl')
        loss = (penalty(ref, stats) + exercise_penalty(baseline_tasks, tasks)
                + series_penalty(baseline_series, series))
        ranking.append(dict(loss=loss, held=held, series=series, name=path.parent.name,
                            stats=stats, exercises=tasks, weights=weights))
    ranking.sort(key=rank)
    (root / 'ranking.json').write_text(json.dumps(ranking, indent=2))
    return root / ranking[0]['name'] / 'policy.json'


def rank(row):
    return (-row['held'], row['loss'], row['name'])


def save_state(root, passed, failed):
    carry = json.loads((root / 'carry.json').read_text())
    ranking = json.loads((root / 'ranking.json').read_text())
    # Preserve the best comparison policy across generations as well as this
    # round's winner and two alternatives. Never overwrite the studio weights.
    best = ranking[0]
    # Never compare scores from incompatible objectives.
    if type(carry.get('elite', {}).get('held')) is int and rank(carry['elite']) < rank(best):
        best = carry['elite']
    parents = []
    for row in [best] + ranking:
        if row['weights'] not in parents:
            parents.append(row['weights'])
        if len(parents) == 4:
            break
    state = dict(cycle=carry['cycle']+1, parents=parents, elite=best,
                 winner=ranking[0]['name'], passed_weights=ranking[0]['weights'] if passed else None,
                 failed=failed)
    state['pass'] = passed
    (root / 'state.json').write_text(json.dumps(state, indent=2))


def evaluate(out, policy, first, n=24, grip='validation'):
    out.mkdir(exist_ok=True)
    def run(name, command, env=None):
        with (out / name).open('w') as f:
            subprocess.run(command, check=True, stdout=f, env=env, timeout=480)

    with ThreadPoolExecutor(1) as pool:
        check = pool.submit(run, 'grip.json',
                            ['node', 'scripts/ana-grip-eval.mjs', grip,
                             'docs/studies/rummage/people-policy.bin'],
                            dict(os.environ, REACT_POLICY=str(policy), REACT_FIRST=str(first)))
        run('pairs.txt', [SOLVER, 'pairs', str(n), str(first), policy])
        run('single.txt', [SOLVER, policy, str(n), str(first+1000)])
        check.result()
    pairs = table(out / 'pairs.txt', n, first)
    singles = table(out / 'single.txt', n, first+1000, False)
    visible = [r for r in singles if not r[3]]
    same = [r for r in pairs if not r[2]]
    switch = [r for r in pairs if r[2]]
    bin_test = json.loads((out / 'grip.json').read_text())
    assert bin_test['count'] == (4 if grip == 'comparison' else 8)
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


def review(b, c, require_grip=True):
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
        'retention demonstrated': not require_grip or c['retained_3s'] > 0,
    }
    return [name for name, passed in checks.items() if not passed]


def lost_holds(reference, candidate):
    # A new successful hold elsewhere must not cancel a known loss.
    def retained(path):
        rows = json.loads((path / 'grip.json').read_text())['rows']
        return {(r['seed'], r['rim'], r['junk']): r['retained'] for r in rows}
    b, c = retained(reference), retained(candidate)
    assert b.keys() == c.keys()
    return [f'lost hold {key[0]}' for key in b if b[key] > c[key]]


def replay(root, name, weights):
    path = root / name / 'continuous.jsonl'
    with path.open('w') as f:
        result = subprocess.run(['node', 'scripts/ana-reactions.mjs', weights],
                                stdout=f, timeout=240)
    stats = series_stats(path)
    if stats is not None:
        result.check_returncode()
    return stats


def series_stats(path):
    rows = [json.loads(line) for line in path.read_text().splitlines()]
    if rows and 'fall' in rows[-1]:
        return None
    assert [r['round'] for r in rows] == list(range(30))
    same, switch = [], []
    for prev, row in zip(rows, rows[1:]):
        (same if row['side'] == prev['side'] else switch).append(row)
    assert len(same) == 14 and len(switch) == 15
    def latency(group):
        return st.median(r['moveTicks'] if r['moveTicks'] is not None else 136 for r in group) / .24
    return dict(repeat_ms=latency(same), switch_ms=latency(switch),
                repeat_cm=100*st.mean(r['extraM'] for r in same),
                switch_cm=100*st.mean(r['extraM'] for r in switch),
                wrist_deg=max(r['bendDeg'] for r in rows),
                peak_accel_3d=max(r['maxAccel'] for r in rows),
                rms_accel_3d=math.sqrt(sum(r['sumSq'] for r in rows)/sum(r['samples'] for r in rows)),
                misses=sum(r['moveTicks'] is None for r in rows))


def continuous(root, winner, failed):
    with ThreadPoolExecutor(2) as pool:
        live = pool.submit(replay, root, 'baseline', LIVE)
        test = pool.submit(replay, root, 'candidate', winner)
        b, c = live.result(), test.result()
    assert b, 'Live reference fell during continuous replay'
    if not c:
        failed.append('continuous fall')
        return []
    if (c['repeat_ms'] > 250 or c['switch_ms'] > b['switch_ms'] + 1000/240 or
            c['repeat_cm'] < b['repeat_cm'] or c['switch_cm'] < .98*b['switch_cm'] or
            c['wrist_deg'] > min(18, b['wrist_deg']+.25) or c['misses'] or
            c['peak_accel_3d'] > b['peak_accel_3d']*1.05 or c['rms_accel_3d'] > b['rms_accel_3d']*1.05):
        failed.append('continuous replay')
    return ['', '30 uninterrupted studio cues', '', '| Measure | Live | Candidate |',
            '|---|---:|---:|'] + [f'| {k} | {b[k]:.3f} | {c[k]:.3f} |' for k in b]


def main(root, first):
    winner = select(root)
    held = interruption(json.loads((winner.parent/'interruption.json').read_text()))
    b = evaluate(root / 'baseline', LIVE, first)
    c = evaluate(root / 'candidate', winner, first)
    failed = review(b, c)
    failed.extend(lost_holds(root / 'baseline', root / 'candidate'))
    if held != 2:
        failed.append('interrupted lift')
    series = series_stats(winner.parent / 'series.jsonl')
    if series is None or series['misses']:
        failed.append('comparison sequence')
    confirmation = []
    if not failed:
        # Only a prospect that passes every initial gate sees the second set.
        # Use fresh bin seeds here as well as fresh cues and sleeve loads.
        ref = evaluate(root / 'confirm-live', LIVE, first+200, grip='fresh')
        finalist = evaluate(root / 'confirm-candidate', winner, first+200, grip='fresh')
        failed.extend('confirmation ' + k for k in review(ref, finalist, require_grip=False))
        failed.extend(lost_holds(root / 'confirm-live', root / 'confirm-candidate'))
        confirmation = ['', 'Independent confirmation', '', '| Measure | Live | Candidate |', '|---|---:|---:|']
        confirmation += [f'| {k} | {ref[k]:.3f} | {finalist[k]:.3f} |' for k in ref]
    if not failed:
        confirmation += continuous(root, winner, failed)
    if (root / 'carry.json').exists():
        save_state(root, not failed, failed)
    decision = 'HOLD' if failed else 'PASS FOR REVIEW'
    lines = [f'# {decision} · {winner.parent.name}', '',
             'Failed checks — ' + (', '.join(failed) or 'none'), '',
             f'Known interrupted lifts retained for 3 seconds during selection — {held}/2.', '',
             '48 same-arm pairs, 48 switches, 48 single cues plus masked controls, 8 Bin trials with lights.',
             '', '| Measure | Live | Candidate |', '|---|---:|---:|']
    lines += [f'| {k} | {b[k]:.3f} | {c[k]:.3f} |' for k in b]
    lines += confirmation
    report = '\n'.join(lines) + '\n'
    (root / 'report.md').write_text(report)
    print(report)
    if 'GITHUB_STEP_SUMMARY' in os.environ:
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            f.write(report)


if __name__ == '__main__':
    if sys.argv[1] == 'start':
        start(Path(sys.argv[2]), int(sys.argv[3]), Path(sys.argv[4]))
    elif sys.argv[1] == 'touch':
        fit_touch(Path(sys.argv[2]).resolve())
    else:
        main(Path(sys.argv[1]).resolve(), int(sys.argv[2]))
