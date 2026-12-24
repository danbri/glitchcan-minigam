#!/usr/bin/env python3
"""C1 of CHECK.md: the main tables again from the raw json files, own code.   python3 recompute.py"""
import json, os, itertools, math, numpy as np
from scipy.stats import spearmanr
H = os.path.dirname(os.path.abspath(__file__)); B = H + '/..'; SC = json.load(open(B + '/../ear/ear-scale.json')); SN = json.load(open(B + '/../ear/ear-scale-nobdl.json')); PT = ['near6', 'near9', 'fault7', 'utmos']
def parts(v, S=SC): u = dict(v, utmos=5 - v['utmos22']); return np.array([100 * (u[p] - S[p][0]) / (S[p][1] - S[p][0]) for p in PT])
def group(g, real=False, base=B):
    L = json.load(open(f'{base}/lists/{g}.json')); J = json.load(open(f'{base}/scores/{g}.json')); D = {}
    for k, v in J.items(): D.setdefault(k.split('/')[1].split('__')[0], []).append(np.r_[parts(v), v.get('p808', v.get('dnsmos-p808')), v.get('ovrl', v.get('dnsmos-ovrl'))])
    nat = [] if g[:3] == 'tts' or real else ['R' if g[:4] == '2021' else 'A']; S = [s for s in L['systems'] if s in D and s not in nat]
    return S, np.array([L['systems'][s] for s in S]), np.array([np.mean(D[s], 0) for s in S])
E4 = lambda X: X[:, :4].mean(1); N3 = lambda X: X[:, :3].mean(1); JD = {'ear': E4, 'no utmos': N3, 'utmos': lambda X: X[:, 3], 'near6': lambda X: X[:, 0], 'near9': lambda X: X[:, 1], 'fault7': lambda X: X[:, 2], 'p808': lambda X: -X[:, 4]}
rho = lambda a, b: spearmanr(a, b)[0]
def boot(G, f, n=1000, seed=9):
    r = np.random.default_rng(seed); o = []
    for _ in range(n):
        q = []
        for S, m, X in G: i = r.integers(0, len(m), len(m)); q.append(f(X[i], m[i]))
        o.append(np.nanmean(q))
    return np.nanstd(o)
if __name__ == '__main__':
    import warnings; warnings.filterwarnings('ignore')
    for n, gs in (('six years', ['2008', '2009', '2010', '2011', '2013', '2016']), ('clean open', ['2020m', '2020s', 'ttsdsA']), ('closed', ['2012', '2021', '2023', 'ttsdsB'])):
        G = [group(g) for g in gs]; print('\n' + n, 'systems', [len(g[0]) for g in G])
        for k, f in JD.items(): h = lambda X, m, f=f: rho(-f(X), m); d = lambda X, m, f=f: rho(-f(X), m) - rho(-E4(X), m); v = [h(X, m) for _, m, X in G]; print('%-9s' % k, ' '.join('%5.2f' % x for x in v), '  mean %.2f +- %.2f   minus ear %+.2f +- %.2f' % (np.mean(v), boot(G, h), np.mean([d(X, m) for _, m, X in G]), boot(G, d)))
        A = [(abs(a - b), (a < b) == (m[i] > m[j])) for S, m, X in G for e in [E4(X)] for i, j in itertools.combinations(range(len(m)), 2) for a, b in [(e[i], e[j])] if m[i] != m[j]]
        print('people agree:', ', '.join('%d-%d %.0f %% (%d)' % (lo, hi, 100 * np.mean([o for d, o in A if lo <= d < hi]), sum(lo <= d < hi for d, _ in A)) for lo, hi in ((0, 5), (5, 10), (10, 20), (20, 40), (40, 999))))
        X = np.concatenate([x[:, :4] - x[:, :4].mean(0) for _, _, x in G]); e = X.mean(1); print('SD of the parts between systems, points:', dict(zip(PT, X.std(0).round(1))), '| share of the variance of ear:', dict(zip(PT, (X.T @ e / 4 / (e @ e)).round(2))), '| corr of ear with each part', np.round([np.corrcoef(e, X[:, j])[0, 1] for j in range(4)], 2))
        M = np.concatenate([m - m.mean() for _, m, _ in G]); print('points for 1 MOS %.0f' % (-(M @ e) / (M @ M)))
    S, m, X = group('2012'); r = rho(-E4(X), m); z = math.atanh(r); s = 1.06 / (len(m) - 3) ** .5; print('\n2012: rho %.3f, 95 %% by Fisher %.2f to %.2f; one system left out: %s' % (r, math.tanh(z - 1.96 * s), math.tanh(z + 1.96 * s), np.round([rho(-np.delete(E4(X), i), np.delete(m, i)) for i in range(len(m))], 2)))
    for k, f in JD.items(): print('  2012', k, 'Pearson %.2f' % np.corrcoef(-f(X), m)[0, 1])
    print('\ndecisions, first minus second, paired'); J = json.load(open(B + '/scores/own.json')); D = {}
    for k, v in J.items(): d, f = k.split('/'); D.setdefault(d, {})[f] = np.r_[parts(v, SN), -100 * v['dnsmos-p808'], -100 * v['dnsmos-ovrl'], -100 * v['distill']]
    for a, b in (('h1-s0', 'live-s0'), ('z0-a0-s0', 'g0-s0'), ('z0-a0.5-s0', 'g0-s0'), ('z0-a1-s0', 'g0-s0'), ('z0-a1-s0', 'z0-a0-s0'), ('rec-z0-true', 'rec-z0-zero'), ('k8', 'k0'), ('k9', 'k8'), ('k4', 'k2'), ('src', 'zero'), ('mouth', 'zero')):
        F = sorted(set(D[a]) & set(D[b])); d = np.array([D[a][f] - D[b][f] for f in F]); q = np.c_[d[:, :4].mean(1), d[:, :3].mean(1), d]; print('%-26s n %d ' % (f'{a} - {b}', len(F)) + '  '.join('%s %+.1f+-%.1f' % (n, x, y) for n, x, y in zip(['ear', 'no utmos'] + PT + ['p808', 'ovrl', 'distill'], q.mean(0), q.std(0, ddof=1) / len(F) ** .5)))
