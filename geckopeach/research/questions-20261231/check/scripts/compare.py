"""B, C, D, F of ../../check.md.   python3 compare.py <ours.json> <readers.json> ... """
import json, sys, numpy as np
O = json.load(open(sys.argv[1])); A = [json.load(open(f)) for f in sys.argv[2:]]; allr = {k: v for a in A for k, v in a.items()}
X = lambda v: [v['up'], v['end'], v['slope'], v['low']]; Q = lambda v: np.round(np.percentile(v, [25, 50, 75]), 1); N = ['womandrift', 'womanask', 'mancalm', 'manask']
print('A. readers'); 
for s in ('F', 'M', 'FM'):
    for k in ('plain', 'statement'):
        L = [v for v in allr.values() if v['kind'] == k and v['sex'] in s]; u = np.array([v['up'] for v in L]); g = u >= 2; print(f'  {s:3s}{k:10s}{len(L):4d} of {len({v["reader"] for v in L})} readers: up {100 * g.mean():.0f} ({100 * (g.mean() * (1 - g.mean()) / len(g)) ** .5:.0f}) % | all {Q(u)} SD {u.std():.1f} | those that go up {Q(u[g])} 95, 99 %: {np.round(np.percentile(u, [95, 99]), 1)} | end {Q([v["end"] for v in L])} | quick 50, 95, 99 %: {np.round(np.percentile([v["quick"] for v in L], [50, 95, 99]), 1)}')
def fit(R): # linear rule, both kinds the same weight
    a, b = [np.array([X(v) for v in R if v['kind'] == k]) for k in ('plain', 'statement')]; S = (np.cov(a.T) + np.cov(b.T)) / 2; w = np.linalg.solve(S, a.mean(0) - b.mean(0)); return w, -w @ (a.mean(0) + b.mean(0)) / 2
for i in range(len(A)):
    if len(A) < 2: break
    w, c = fit(list(A[i].values())); T = A[1 - i].values(); f = lambda k: np.mean([w @ X(v) + c > 0 for v in T if v['kind'] == k]); print(f'C. line from {sys.argv[2 + i][-15:]}, tested on the other: questions on the question side {100 * f("plain"):.0f} %, statements {100 * f("statement"):.0f} %')
w, c = fit(list(allr.values())); print('weights', np.round(w, 2), round(c, 2)); side = lambda v: w @ X(v) + c
print('\nB. up/end/side for each text'); ids = list(O[N[0]])
for i in ids: print(f'{i:7s}', ' | '.join(f'{O[p][i]["up"]:5.1f} {O[p][i]["end"]:5.1f} {side(O[p][i]):5.1f} q{O[p][i]["quick"]:4.1f}' if i in O[p] else '-' for p in N))
Kinds = sorted({i[0] for i in ids})
R99 = np.percentile([v['up'] for v in allr.values() if v['kind'] == 'plain'], 99); q99 = np.percentile([v['quick'] for v in allr.values() if v['kind'] == 'plain'], 99)
for k in ['pn', *Kinds]:
    print('kind', k)
    for p in N:
        I = [i for i in O[p] if i[0] in k and '.' not in i]
        if not I: continue
        u = np.array([O[p][i]['up'] for i in I]); print(f'   {p:11s}{len(I):3d} up {(u >= 2).sum():3d} | {Q(u)} SD {u.std():.1f} | end {Q([O[p][i]["end"] for i in I])} | question side {sum(side(O[p][i]) > 0 for i in I):3d} | over the 99 % of readers: {(u > R99).sum()}, too quick {sum(O[p][i]["quick"] > q99 for i in I)}')
for a, b in ((N[0], N[1]), (N[2], N[3])): L = [(i, round(O[a][i]['up'], 1), round(O[b][i]['up'], 1)) for i in ids if i[0] in 'pn' and O[b][i]['up'] < O[a][i]['up'] - 2]; print(b, 'smaller than before by 2 or more:', len(L), L)
