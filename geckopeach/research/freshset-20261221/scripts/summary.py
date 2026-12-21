"""Summary of the fresh-set checks: for each comparison A -> B (cmp5.py JSON), per voice: four-judge mean WER change
+- SE, worst cell (largest z = change / SE), UTMOS22 change +- SE, and the rule verdict.
Rule (as used for the 2026-12-21 adoptions): FAIL if any judge-condition cell is worse by more than 2 SE; otherwise
PASS if the mean is better (below 0), or flat (within 2 SE) with UTMOS22 up by more than 2 SE; otherwise FLAT.
  python3 -I summary.py <out.md> <name>:<cmp.json>:<A>:<B> ...      Record: docs/geckopeach-freshset-20261221.md."""
import sys, json
out, specs = sys.argv[1], sys.argv[2:]
J = {'whisper-small': 'Whisper', 'parakeet-tdt': 'Parakeet', 'moonshine-base': 'Moonshine', 'hubert-large': 'HuBERT'}
L = ['| comparison | voice | cells | mean WER change +- SE | worst cell | UTMOS22 change +- SE | rule |', '|---|---|---|---|---|---|---|']
rows = []
for sp in specs:
    name, f, a, b = sp.split(':')
    d = json.load(open(f))
    for v in ['man', 'woman', 'boy', 'girl']:
        if f'{v}|mean' not in d: continue
        m, se, n = d[f'{v}|mean']
        cells = [(k.split('|')[1], k.split('|')[2], x) for k, x in d.items() if k.startswith(v + '|') and k.count('|') == 2]
        if not cells: continue
        worst = max(cells, key=lambda c: c[2][2] / max(c[2][3], 1e-9))
        bad = [c for c in cells if c[2][2] > 2 * c[2][3]]
        u = d.get(f'{v}|utmos22')
        verdict = 'FAIL' if bad else ('PASS' if m < 0 and abs(m) > 2 * se else ('PASS (UTMOS22)' if u and u[2] > 2 * u[3] else ('pass (mean better, < 2 SE)' if m < 0 else 'FLAT/worse')))
        ws = '%s %s %+.1f +- %.1f' % (J[worst[0]], worst[1], worst[2][2], worst[2][3])
        us = '%+.3f +- %.3f' % (u[2], u[3]) if u else '-'
        L.append(f'| {name} ({a} -> {b}) | {v} | {n} | {m:+.2f} +- {se:.2f} | {ws} | {us} | {verdict} |')
        rows.append({'comparison': name, 'from': a, 'to': b, 'voice': v, 'cells': n, 'mean': m, 'se': se, 'worst': ws,
                     'cells_worse_2se': [f'{J[c[0]]} {c[1]}' for c in bad], 'utmos22': u, 'verdict': verdict})
open(out, 'w').write('\n'.join(L) + '\n')
json.dump(rows, open(out.replace('.md', '.json'), 'w'), indent=1)
print('\n'.join(L))
