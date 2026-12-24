#!/usr/bin/env python3
"""Inside a system: does a judge know which sentences a system said well? (README.md, last point of section 4)   python3 within.py [groups]"""
import sys; from ana import *
G = [g for g in (sys.argv[1:] or ['2008', '2009', '2010', '2011', '2013', '2020m', '2020s']) if os.path.exists(f'{H}/scores/{g}.json')]
Q = ['ear'] + PART + ['dnsmos-ovrl', 'dnsmos-p808', 'pro', 'distill', 'gv', 'mov', 'fine']; T = {}
def two(a, s, i):
    a = a.astype(float).copy()
    for _ in range(30):
        for k in (s, i): m = np.bincount(k, a) / np.maximum(np.bincount(k), 1); a -= m[k]
    return a
for g in G:
    L = json.load(open(f'{H}/lists/{g}.json')); J = json.load(open(f'{H}/scores/{g}.json')); V = json.load(open(f'{H}/scores/vary-{g}.json')); R = []
    for _, s, i, m, _ in L['files']:
        k = f'{g}/{s}__{i}.wav'
        if k in J and k in V and s != NAT.get(g, 'A'): v = {**J[k], **V[k], 'utmos': 5 - J[k]['utmos22']}; p = [100 * (v[q] - SC[q][0]) / (SC[q][1] - SC[q][0]) for q in PART]; R.append((s, i, m, [-np.mean(p)] + [-q for q in p] + [v[q] for q in Q[5:]]))
    s = np.unique([r[0] for r in R], return_inverse=True)[1]; i = np.unique([r[1] for r in R], return_inverse=True)[1]; T[g] = s, two(np.array([r[2] for r in R]), s, i), np.stack([two(np.array([r[3][j] for r in R]), s, i) for j in range(len(Q))], 1)
def stat(gs, ix=None):
    Y, X = [], []
    for g in gs:
        s, y, x = T[g]; k = np.arange(len(s)) if ix is None else np.concatenate([np.flatnonzero(s == q) for q in ix[g]]); Y.append(y[k]); X.append(x[k])
    Y, X = np.concatenate(Y), np.concatenate(X); r = [np.corrcoef(X[:, j], Y)[0, 1] for j in range(len(Q))]; c = []
    for j in range(9): c.append(np.linalg.lstsq(np.stack([X[:, j] / X[:, j].std(), X[:, Q.index('gv')]], 1), Y, rcond=None)[0][1])
    for j in range(9): c.append(np.linalg.lstsq(np.stack([X[:, Q.index('gv')], Y], 1), -X[:, j] * (1 if j < 5 else 100), rcond=None)[0][0])
    return np.array(r + c)
r = np.random.default_rng(2); IX = [{g: r.integers(0, T[g][0].max() + 1, T[g][0].max() + 1) for g in G} for _ in range(400)]
for nm, gs in [(g, [g]) for g in G] + [('not clean', [g for g in G if g in DIRTY]), ('clean', [g for g in G if g not in DIRTY]), ('all', G)]:
    if not gs: continue
    v = stat(gs); b = np.std([stat(gs, i) for i in IX], 0); n = len(Q); f = lambda j, d=2: f'{v[j]:+.{d}f} +- {b[j]:.{d}f}' + ('*' if abs(v[j]) > 2 * b[j] else ' ')
    print(f'\n{nm} (n = {sum(len(T[g][0]) for g in gs)} files)\n  correlation with the rating   ' + '  '.join(f'{q} {f(j)}' for j, q in enumerate(Q)) + '\n  rating: points of MOS for 1 dB more gv, judge equal   ' + '  '.join(f'{q} {f(n + j, 3)}' for j, q in enumerate(Q[:9])) + '\n  judge: points worse for 1 dB more gv, rating equal   ' + '  '.join(f'{q} {f(n + 9 + j, 1)}' for j, q in enumerate(Q[:9])))
