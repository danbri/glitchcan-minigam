# Knobs JSON (LIQUID_KNOBS + lFit/rFit) from a tools/lgesture.mjs fit: one set per allophone.
#   python3 geckopeach/tools/lgknobs.py <cf.json> <set> [--fit 1] [--extra '{"GESTURE_KNOBS.x": 1}'] [--pool]
# --pool: the pooled 'all' fit for every allophone. Record: docs/geckopeach-lgesture-20261221.md.
import json, sys
a = sys.argv
cf = json.load(open(a[1])); st = a[2]
fit = float(a[a.index('--fit') + 1]) if '--fit' in a else 1.0
extra = json.loads(a[a.index('--extra') + 1]) if '--extra' in a else {}
cls = cf['cls'].lower()
allos = ['onset', 'coda', 'syl'] if cls == 'l' else ['onset', 'coda']
k = {('GESTURE_KNOBS.lFit' if cls == 'l' else 'GESTURE_KNOBS.rFit'): fit}
for al in allos:
    row = cf['allo']['all' if '--pool' in a else al]['sets'][st]
    for nm, v in zip(row['names'], row['p']):
        f = 'd' + nm if nm in ('q0', 'q1', 'q2', 'q3') else nm
        k[f'LIQUID_KNOBS.{cls}_{al}_{f}'] = v
k.update(extra)
print(json.dumps(k, separators=(",", ":")))
