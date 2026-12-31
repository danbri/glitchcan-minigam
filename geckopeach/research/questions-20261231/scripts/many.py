"""The points of the engine for the questions that readers said (points.mjs), by kind.   python3 many.py <points.json> [part of the kind]"""
import json, sys, numpy as np
P = json.load(open(sys.argv[1])); M = {p: np.median([np.median(s['y']) for v in R.values() for s in v]) for p, R in P.items()}
for p, R in P.items():
    B = {}
    for i, v in R.items():
        if len(v) != 1 or len(v[0]['y']) < 2: continue
        y = np.array(v[0]['y']); l = y[-2:].reshape(-1); B.setdefault(i.split('|')[0], []).append((l[-1] - l.min(), l[-1] - np.median(y), y.max() - M[p]))
    print('\n' + p)
    for k, v in B.items(): v = np.array(v); u = v[:, 0] >= 2; print(f'{k:7s}{len(v):4d} up {100 * u.mean():3.0f} %', 'size', np.round(np.percentile(v[u, 0], [25, 50, 75]), 1) if u.any() else '', 'end over middle', np.round(np.percentile(v[u, 1], [25, 50, 75]), 1) if u.any() else '', 'SD of up %.1f' % v[:, 0].std(), 'highest, 50, 99.5 %%, all: %s' % np.round(np.percentile(v[:, 2], [50, 99.5, 100]), 1))
