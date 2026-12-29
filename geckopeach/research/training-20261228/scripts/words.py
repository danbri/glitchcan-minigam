"""Wrong words against the homepage, per group of texts, with an error from 4,000 redraws of the sentences.   python3 words.py <small.json> [<parakeet.json>] [words.json]"""
import json, sys
import numpy as np
O = {}; R = np.random.default_rng(1)
for f in [a for a in sys.argv[1:] if not a.endswith('words.json')]:
    q = json.load(open(f)); E = {}
    for r in q['rows']: E.setdefault(r['engine'], {})[r['id']] = (r['edits'], r['words'], r['ref'], r['hyp'])
    for name, pick in (('fresh f1-f24', 'f'), ('all 78', 'tkfw')):
        for e in E:
            b = 'woman-today' if e.startswith('woman') else 'today'; ids = [i for i in E[e] if i[0] in pick]; a = np.array([E[e][i][0] - E[b][i][0] for i in ids]); w = np.array([E[e][i][1] for i in ids]); s = [100 * a[k].sum() / w[k].sum() for k in R.integers(0, len(ids), (4000, len(ids)))]
            O[f'{q["model"]} | {name} | {e}'] = v = dict(wrong=int(sum(E[e][i][0] for i in ids)), words=int(w.sum()), pct=round(100 * sum(E[e][i][0] for i in ids) / w.sum(), 2), against_today=round(100 * a.sum() / w.sum(), 2), error=round(float(np.std(s)), 2)); print(q['model'], name, e, v)
    for e in E:
        for i, r in E[e].items():
            if r[0] and e in ('rhythm', 'both', 'sound', 'today'): print('  ', e, i, r[0], '|', r[2], '|', r[3])
if sys.argv[-1].endswith('words.json'): json.dump(O, open(sys.argv[-1], 'w'), indent=1)
