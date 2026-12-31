"""How large is the change against pairs with a known size? (test E)   python3 size.py <table> <points F> <points M> <points of older pairs>      statements over three words: RMS difference of the points, middle; largest syllable; both limits of rule 10"""
import json, sys, numpy as np; from tables import Table
T = Table(sys.argv[1]); F = T.first
def show(n, D): r = np.array([((d ** 2).mean() ** .5, np.nanmax((d ** 2).mean(1)) ** .5, ((d - d.mean()) ** 2).mean() ** .5) for d in D if len(d) > 3]); print(f'{n}, {len(r)}: RMS {np.median(r[:, 0]):.2f} (without the mean {np.median(r[:, 2]):.2f}), largest syllable {np.median(r[:, 1]):.1f}, both limits {100 * np.mean((r[:, 0] >= 1.5) & (r[:, 1] >= 3)):.0f} %')
for f, who, g in zip(sys.argv[2:4], ('woman', 'man'), 'FM'):
    P = json.load(open(f)); show(who + ': new less today', [np.array(x[0]['y']) - np.array(P[who + 'ask2'][i][0]['y']) for i, x in P[who + 'ends'].items() if len(x) == 1 and len(x[0]['words']) > 3])
t = T.same(T.today('p')); r = T.today('r'); r = T.same(r)
from measures import kind
for g in 'FM':
    J = [j for j in range(len(T.S)) if T.g[j] == g and kind(T.S[j]) == '.' and len(T.S[j]['words']) > 3 and T.o[F[j]:F[j + 1]].mean() > .7]
    fill = lambda j, y: np.interp(np.arange(4 * (F[j + 1] - F[j])), np.flatnonzero(T.o[F[j]:F[j + 1]].ravel()), y[F[j]:F[j + 1]].ravel()[T.o[F[j]:F[j + 1]].ravel() > 0]).reshape(-1, 4)
    show(g + ': real reader less today, times of the reader', [fill(j, T.y) - fill(j, t) for j in J]); show(g + ': page 9 melody (readers only) less today', [r[F[j]:F[j + 1]] - t[F[j]:F[j + 1]] for j in J])
P = json.load(open(sys.argv[4]))
for a, b in (('womantune', 'womanclear'), ('mantune', 'manboth'), ('womanask2', 'womanclear'), ('womanplain', 'womanclear'), ('mansharp', 'manboth')): show(f'{a} less {b}', [np.array(x['y']) - np.array(y['y']) for i in P[a] for x, y in zip(P[a][i], P[b][i]) if x['end'] != '?' and len(x['words']) > 3 and len(x['y']) == len(y['y'])])
