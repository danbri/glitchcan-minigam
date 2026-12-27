"""Rules L1 to L3 for the texture distances.  python3 order2.py <dist.json> <tex.json>"""
import sys; import order as O
from order import *
T = json.load(open(sys.argv[2]))
for p, v in T.items():
    for i, d in v.items():
        if p in J and i in J[p]: J[p][i].update(d)
O.LAD = [L[:3] if L[1] == 'ring2' else L for L in LAD]; LN = N + ['mel%d' % k for k in range(4)]
OK = [k for k in OUR if nm[k] in T and len(T[nm[k]]) >= 10]; O.OUR = OK; have = all(nm[k] in T for L in O.LAD for k in L)
S = {w: l2('spec', 0, w, OK) for w in (0, 4)}
print('sounds:', OK); print('ear, UTMOS22 of fit-src, fit-mouth, w574 on the same sentences:', [[round(float(np.mean([E[k][i][w] for i in E['fit-src']]))) for w in (0, 4)] for k in ('fit-src', 'fit-mouth', 'w574')])
print('%-22s known order | as ear, minus spectral | as UTMOS22, minus spectral | fits minus w574 (%%, +- SE, farther on)' % 'measure')
R = [('spec', 0, 'spectral loss')] + [(m, j, f'{LN[j]} {m}') for m in ('gram', 'cent', 'spread') for j in range(24)] + [(m, (20, 21, 22, 23), 'spectra ' + m) for m in ('gram', 'cent', 'spread')] + [(m, t, f'{n} {m}') for m in ('gram', 'cent') for t, n in (((2, 3, 4, 5), 'conv3-6'), ((8, 9, 10), 'L1-3'), ((3, 5, 8, 10), 'c4 c6 L1 L3'))]
for m, j, n in R:
    a, b, u = l1(m, j) if have else np.array([np.nan] * 3), l2(m, j, 0, OK), l2(m, j, 4, OK); f = lambda v: '%.0f +- %.0f' % (100 * np.nanmean(v), 100 * se(v)); q = []
    for k in ('fit-src', 'fit-mouth'): c = [i for i in I if i in J[nm[k]] and (m == 'spec' or m in J[nm[k]][i])]; d = np.array([val(k, i, m, j) - val('w574', i, m, j) for i in c]) / np.mean([val('w574', i, m, j) for i in c]) * 100; q.append('%+.0f +- %.0f (%d/%d)' % (d.mean(), se(d), (d > 0).sum(), len(d)))
    print('%-22s %9s | %9s  %9s%s | %9s  %9s%s | %s' % (n, f(a), f(b), f(b - S[0]), '*' if np.nanmean(b - S[0]) > 2 * se(b - S[0]) else ' ', f(u), f(u - S[4]), '*' if np.nanmean(u - S[4]) > 2 * se(u - S[4]) else ' ', '   '.join(q)))
