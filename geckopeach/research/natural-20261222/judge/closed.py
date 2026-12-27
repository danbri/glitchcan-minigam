#!/usr/bin/env python3
"""The closed test, one time: ear against the new judge of weights.json on 2012, 2021, 2023, ttsdsB.   python3 closed.py"""
from ana import *; W = json.load(open(H + '/weights.json')); G = CLOSED; D = {g: load(g) for g in G}; I = {g: inside(g) for g in G if g != 'ttsdsB'}
def val(M, k):   # higher = better
    if k == 'new': return sum(x * (-M[p] / 100 if p in PART else M[p]) for p, x in W.items())
    if k.startswith('no '): return -np.mean([M[p] for p in PART if p != k[3:]], 0)
    return -M[k] if k in PART + ['ear'] else M[k]
K = ['ear', 'new'] + PART + ['no near6', 'no near9', 'no fault7', 'no utmos', 'dnsmos-ovrl', 'dnsmos-p808', 'pro', 'distill', 'gv', 'mov']; r = np.random.default_rng(11)
IX = [{g: r.integers(0, len(D[g][1]), len(D[g][1])) for g in G} for _ in range(2000)]; J = [{g: r.integers(0, I[g][0].max() + 1, I[g][0].max() + 1) for g in I} for _ in range(400)]; print('systems', {g: len(D[g][1]) for g in G}, 'files', {g: len(I[g][0]) for g in I})
def table(nm, gs, f, B):
    v = {k: [f(k, g, None) for g in gs] for k in K}; b = {k: np.array([[f(k, g, i[g]) for g in gs] for i in B]) for k in K}; en = [j for j, g in enumerate(gs) if g in ('2012', 'ttsdsB')]; print(f'\n{nm}\n%-12s' % '' + ' '.join('%7s' % g for g in gs) + '    mean           minus ear         mean English    minus ear')
    for k in K:
        d = b[k] - b['ear']; e = np.array(v[k]) - np.array(v['ear']); m = lambda a, j=slice(None): (np.nanmean(np.array(a)[..., j], -1)); print('%-12s' % k + ' '.join('%7.2f' % x for x in v[k]) + '  %5.2f +- %.2f   %+.3f +- %.3f   %5.2f +- %.2f   %+.3f +- %.3f' % (m(v[k]), np.nanstd(m(b[k])), m(e), np.nanstd(m(d)), m(v[k], en), np.nanstd(m(b[k], en)), m(e, en), np.nanstd(m(d, en))))
def F(fn): return lambda k, g, i: fn(val(D[g][2], k)[i if i is not None else slice(None)], D[g][1][i if i is not None else slice(None)])
def ins(k, g, i):
    s, y, M = I[g]; j = np.arange(len(s)) if i is None else np.concatenate([np.flatnonzero(s == q) for q in i]); return np.corrcoef(val(M, k)[j], y[j])[0, 1]
table('rank between systems (main)', G, F(spear), IX); table('pairs in the right order', G, F(pairs), IX); table('low half (both 3.0 or less)', G, F(lambda a, m: pairs(a, m, .25, 3.0)), IX[:500]); table('inside a system', list(I), ins, J)
