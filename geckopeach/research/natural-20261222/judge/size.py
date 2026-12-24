#!/usr/bin/env python3
"""How large must a difference in ear be before people agree? All pairs of systems of a group (no real speech), by the size of the difference in ear x 100.   python3 size.py [groups]"""
import sys; from ana import *
G = sys.argv[1:] or DIRTY + CLEAN; D = {g: load(g) for g in G}; r = np.random.default_rng(0); BIN = [(0, 5), (5, 10), (10, 20), (20, 40), (40, 999)]
def rows(gs, ix=None):
    o = []
    for k in ('ear', 'no utmos'):
        E, M = [], []
        for g in gs:
            i = np.arange(len(D[g][1])) if ix is None else ix[g]; e = D[g][2]['ear'] if k == 'ear' else np.mean([D[g][2][p] for p in PART[:3]], 0); a, b = np.triu_indices(len(i), 1); ok = i[a] != i[b]; E.append((e[i][a] - e[i][b])[ok]); M.append((D[g][1][i][a] - D[g][1][i][b])[ok])
        E, M = np.concatenate(E), np.concatenate(M)
        for lo, hi in BIN: q = (abs(E) >= lo) & (abs(E) < hi); o += [((E * M)[q] < 0).mean() if q.any() else np.nan, -(np.sign(E) * M)[q].mean() if q.any() else np.nan, q.sum()]
    return np.array(o)
for n, gs in [('six years', [g for g in G if g in DIRTY]), ('clean', [g for g in G if g not in DIRTY])]:
    if not gs: continue
    v = rows(gs).reshape(2, -1, 3); b = np.nanstd([rows(gs, {g: r.integers(0, len(D[g][1]), len(D[g][1])) for g in gs}) for _ in range(300)], 0).reshape(2, -1, 3)
    for j, k in enumerate(('ear', 'mean of near6, near9, fault7')): print(f'{n}, {k}: ' + '; '.join('%d-%s: people agree %.0f +- %.0f %%, MOS %+.2f +- %.2f (%d pairs)' % (lo, hi if hi < 999 else '', 100 * v[j, i, 0], 100 * b[j, i, 0], v[j, i, 1], b[j, i, 1], v[j, i, 2]) for i, (lo, hi) in enumerate(BIN)))
b = []
for n, gs in [('six years', [g for g in G if g in DIRTY]), ('clean', [g for g in G if g not in DIRTY])]:
    if gs: X = np.concatenate([D[g][1] - D[g][1].mean() for g in gs]); Y = np.concatenate([D[g][2]['ear'] - D[g][2]['ear'].mean() for g in gs]); s = X @ Y / (X @ X); print(n, 'ear points for 1 MOS: %.0f' % s, 'left over, SD %.0f points' % (Y - s * X).std())
