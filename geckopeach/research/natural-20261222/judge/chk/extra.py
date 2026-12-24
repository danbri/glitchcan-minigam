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
