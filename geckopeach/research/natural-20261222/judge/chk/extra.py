#!/usr/bin/env python3
"""After the fresh scores were open (additions, not in the rules): size of a difference between two versions of one voice; clean and not clean groups with the 2013 correction; P.808.   python3 extra.py"""
import warnings; warnings.filterwarnings('ignore')
from recompute import *; r = np.random.default_rng(8)
JF, Ja = json.load(open(B + '/scores/2008.json')), json.load(open(H + '/scores/2008arc.json')); LF, La = json.load(open(B + '/lists/2008.json')), json.load(open(H + '/lists/2008arc.json')); si = {f[2] for f in La['files']}; C = [s for s in La['systems'] if s != 'A']
e = np.array([np.mean([parts(JF[f'2008/{s}__{i}.wav']).mean() - parts(Ja[f'2008arc/{s}__{i}.wav']).mean() for i in si]) for s in C]); m = np.array([LF['systems'][s] - La['systems'][s] for s in C]); se = np.array([np.std([parts(JF[f'2008/{s}__{i}.wav']).mean() - parts(Ja[f'2008arc/{s}__{i}.wav']).mean() for i in si], ddof=1) / len(si) ** .5 for s in C])
f0 = lambda e, m: -(e @ m) / (e @ e); f1 = lambda e, m: -np.polyfit(e, m, 1)[0]; I = [r.integers(0, len(m), len(m)) for _ in range(2000)]
print('one voice, 18 makers: MOS for 10 points of ear: line through 0 %.2f +- %.2f, free line %.2f +- %.2f; rest SD %.2f MOS; paired SE of ear in a pair %.0f points' % (10 * f0(e, m), 10 * np.std([f0(e[i], m[i]) for i in I]), 10 * f1(e, m), 10 * np.std([f1(e[i], m[i]) for i in I]), np.std(m + e * f0(e, m)), se.mean()))
D = [(a, b) for a, b in itertools.combinations(range(len(m)), 2)]; print('two makers: the larger gain in ear has the larger gain in MOS: %.0f %% of %d; by 10 points or more %.0f %%' % (100 * np.mean([(e[a] < e[b]) == (m[a] > m[b]) for a, b in D]), len(D), 100 * np.mean([(e[a] < e[b]) == (m[a] > m[b]) for a, b in D if abs(e[a] - e[b]) >= 10])))
gs = ['2008', '2009', '2010', '2011', '2016']; old = [('2012', B), ('2013', B)] + [(g, H) for g in ('2009ES1', '2010ES1', '2010ES3', '2008arc')]; zh = [('2008zh', H), ('2009MH', H), ('2010MH1', H)]; nw = [('2020m', B), ('2020s', B), ('2021', B), ('2023', B), ('2021ss', H), ('2023fs', H)]; tt = [('ttsdsA', B), ('ttsdsB', B)]
JD['even'] = lambda X: (X[:, :3].sum(1) + X[:, 3] / 4) / 4
for n, L in (('files in BVCC (5 groups)', [(g, B) for g in gs]), ('old English, files not in BVCC', old), ('old Mandarin', zh), ('new, not English', nw), ('new English, ttsds', tt)):
    G = [group(g, base=b) for g, b in L]; print('%-32s systems %3d  ' % (n, sum(len(g[0]) for g in G)) + '  '.join('%s %.2f+-%.2f' % (k, np.mean([rho(-f(X), m) for _, m, X in G]), boot(G, lambda X, m: rho(-f(X), m), 400)) for k, f in JD.items()))
print('\nsecond opinions: how often are people with ear, all clean groups, when another judge has the same sign / not (bootstrap over systems)')
ALL = {'old': old + zh, 'new': nw + tt}; L2 = {'P.808': lambda X: -X[:, 4], 'DNSMOS overall': lambda X: -X[:, 5], 'the three parts without UTMOS22': N3}
def tab(Gs, f, lo, hi, ix=None):
    a, b = [], []
    for g, (S, m, X) in enumerate(Gs):
        i = np.arange(len(m)) if ix is None else ix[g]; e, q, z = E4(X)[i], m[i], f(X)[i]; u, v = np.triu_indices(len(i), 1); d = abs(e[u] - e[v]); k = (q[u] != q[v]) & (d >= lo) & (d < hi); ok = (e[u] < e[v]) == (q[u] > q[v]); s = (z[u] < z[v]) == (e[u] < e[v]); a += list(ok[k & s]); b += list(ok[k & ~s])
    return 100 * np.mean(a), 100 * np.mean(b), len(a), len(b)
for n, L in ALL.items():
    Gs = [group(g, base=b) for g, b in L]
    for k, f in L2.items():
        for lo, hi in ((0, 10), (10, 30)): t = tab(Gs, f, lo, hi); z = np.array([tab(Gs, f, lo, hi, [r.integers(0, len(g[1]), len(g[1])) for g in Gs]) for _ in range(200)]); print('%-4s ear %2d-%2d  %-32s agrees %3.0f %% of %3d, does not %3.0f %% of %3d, difference %+.0f +- %.0f' % (n, lo, hi, k, t[0], t[2], t[1], t[3], t[0] - t[1], np.nanstd(z[:, 0] - z[:, 1])))
G8 = [group(g, base=H) for g in ('2009ES1', '2010ES1', '2010ES3', '2008zh', '2009MH', '2010MH1', '2021ss', '2023fs')]; c8 = lambda X: .65 * X[:, 1] / 100 + .35 * X[:, 2] / 100 - .9 * X[:, 4]; q = [rho(-c8(X), m) for _, m, X in G8]; print('\nthe refused repair (8) on the eight fresh groups', np.round(q, 2), 'mean %.2f, minus ear %+.2f +- %.2f' % (np.mean(q), np.mean([rho(-c8(X), m) - rho(-E4(X), m) for _, m, X in G8]), boot(G8, lambda X, m: rho(-c8(X), m) - rho(-E4(X), m))))
gs8 = ('2009ES1', '2010ES1', '2010ES3', '2008zh', '2009MH', '2010MH1', '2021ss', '2023fs'); MV = []
for g, (S, m, X) in zip(gs8, G8): J = json.load(open(f'{H}/scores/{g}.json')); D = {}; [D.setdefault(k.split('/')[1].split('__')[0], []).append(v.get('mov', np.nan)) for k, v in J.items()]; MV.append(np.array([np.nanmean(D[s]) for s in S]))
def reg(j, ix): c = lambda a: a - a.mean(); return np.linalg.lstsq(np.concatenate([np.c_[c(m[i]), c(v[i])] for (S, m, X), v, i in zip(G8, MV, ix)]), np.concatenate([c(X[i, j]) for (S, m, X), i in zip(G8, ix)]), rcond=None)[0][1]
print('points for 1 dB more movement at equal MOS, fresh groups:', ', '.join('%s %+.1f +- %.1f' % (p, reg(j, [np.arange(len(v)) for v in MV]), np.std([reg(j, [r.integers(0, len(v), len(v)) for v in MV]) for _ in range(500)])) for j, p in enumerate(PT)))
