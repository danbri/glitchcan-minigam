"""Rule 1, all test readers together.   python3 pool.py <table> <points.json> <table> <points.json> ...      share of the statements that go up by 2 or more, by length"""
import json, sys, numpy as np; from trial import *
R = {'woman': [], 'man': []}
for t, f in zip(sys.argv[1::2], sys.argv[2::2]):
    T = Table(t); F = T.first; P = json.load(open(f))
    for who, g in (('woman', 'F'), ('man', 'M')):
        for i in P[who + 'ends']:
            j = int(i); a, b = F[j], F[j + 1]; x, y = P[who + 'ends'][i], P[who + 'ask2'][i]
            if T.g[j] != g or b - a < 2 or len(x) != 1 or len(x[0]['y']) < 2: continue
            r = one(np.where(T.o[a:b] > 0, T.y[a:b], np.nan))
            if r: R[who].append((b - a, r[0], one(np.array(y[0]['y']))[0], one(np.array(x[0]['y']))[0]))
print('| | statements | readers | today | new | new less readers | rule |\n|---|---|---|---|---|---|---|')
for who, r in R.items():
    r = np.array(r, float)
    for lo, hi in G: v = r[(r[:, 0] >= lo) & (r[:, 0] <= hi)]; m = 100 * v[:, 1:].mean(0); d = v[:, 3] - v[:, 1]; print(f'| {who}, {lo} to {hi} | {len(v)} | {m[0]:.0f} | {m[1]:.0f} | {m[2]:.0f} | {100 * d.mean():+.1f} ({100 * d.std() / len(d) ** .5:.1f}) | {"holds" if min(m[1], m[0] - 6) <= m[2] <= m[0] + 6 else "**fails**"} |')
