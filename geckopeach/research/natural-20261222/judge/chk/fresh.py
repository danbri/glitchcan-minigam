#!/usr/bin/env python3
"""C2, C3, C4 of CHECK.md from chk/scores.   python3 fresh.py"""
import warnings; warnings.filterwarnings('ignore')
from recompute import *; from scipy.stats import rankdata
OLD = ['2009ES1', '2010ES1', '2010ES3', '2008zh', '2009MH', '2010MH1']; NEW = ['2021ss', '2023fs']; G = {g: group(g, base=H) for g in OLD + NEW + ['2012b']}
JD['even'] = lambda X: (X[:, :3].sum(1) + X[:, 3] / 4) / 4; JD['ovrl'] = lambda X: -X[:, 5]; h = lambda f: (lambda X, m: rho(-f(X), m)); dl = lambda f: (lambda X, m: rho(-f(X), m) - rho(-E4(X), m)); print('== C2 rank between systems, no real speech; systems', {g: len(v[0]) for g, v in G.items()})
print('%-9s' % '' + ' '.join('%8s' % g for g in G) + '   six old         minus ear       two new         minus ear       eight, minus ear'); sets = [OLD, NEW, OLD + NEW]
for k, f in JD.items(): print('%-9s' % k + ' '.join('%8.2f' % h(f)(G[g][2], G[g][1]) for g in G) + '   ' + '   '.join('%.2f+-%.2f  %+.2f+-%.2f' % (np.mean([h(f)(G[g][2], G[g][1]) for g in s]), boot([G[g] for g in s], h(f)), np.mean([dl(f)(G[g][2], G[g][1]) for g in s]), boot([G[g] for g in s], dl(f))) for s in sets))
def prs(gs, f=E4): return np.array([(abs(e[i] - e[j]), (e[i] < e[j]) == (m[i] > m[j]), (X[i, 4] > X[j, 4]) == (e[i] < e[j]), abs(m[i] - m[j]), a) for a, g in enumerate(gs) for S, m, X in [G[g]] for e in [f(X)] for i, j in itertools.combinations(range(len(m)), 2) if m[i] != m[j]])
r = np.random.default_rng(3); print('\n== size: people agree, by the difference in ear; P.808 agrees with ear / does not')
def boots(gs, sel, n=300):
    o = []
    for _ in range(n):
        A = []
        for g in gs:
            S, m, X = G[g]; i = r.integers(0, len(m), len(m)); e, q, z = E4(X)[i], m[i], X[i, 4]; a, b = np.triu_indices(len(i), 1); ok = q[a] != q[b]; A.append(np.c_[abs(e[a] - e[b]), (e[a] < e[b]) == (q[a] > q[b]), (z[a] > z[b]) == (e[a] < e[b])][ok])
        A = np.concatenate(A); o.append(np.mean(A[sel(A), 1]))
    return np.nanstd(o) * 100
for n, s in (('old', OLD), ('new', NEW), ('eight', OLD + NEW)):
    A = prs(s)
    for lo, hi in ((0, 10), (10, 20), (20, 40), (40, 999)):
        q = lambda A: (A[:, 0] >= lo) & (A[:, 0] < hi); y = lambda A: q(A) & (A[:, 2] == 1); z = lambda A: q(A) & (A[:, 2] == 0); print('%-5s %3d-%-3d %3.0f +- %2.0f %% of %3d | P.808 agrees: %3.0f +- %2.0f %% of %3d, does not: %3.0f +- %2.0f %% of %3d | MOS apart %.2f' % (n, lo, hi, *sum(((100 * A[u(A), 1].mean(), boots(s, u), u(A).sum()) for u in (q, y, z)), ()), A[q(A), 3].mean()))
A, B2 = G['2012b'], group('2012'); print('\n2012: rank of the system means of ear, first files against fresh files: %.2f; largest change %.0f points' % (rho(E4(A[2]), E4(B2[2])), abs(E4(A[2]) - E4(B2[2])).max()))
print('\n== C3 two versions of one voice, 2008: full minus arc'); F, a = group('2008'), group('2008arc', base=H); LF = json.load(open(B + '/lists/2008.json')); La = json.load(open(H + '/lists/2008arc.json')); si = {f[2] for f in La['files']}; JF = json.load(open(B + '/scores/2008.json')); Ja = json.load(open(H + '/scores/2008arc.json'))
C = [s for s in a[0] if s in F[0]]; X = np.array([np.mean([np.r_[parts(JF[f'2008/{s}__{i}.wav']), JF[f'2008/{s}__{i}.wav']['dnsmos-p808'], JF[f'2008/{s}__{i}.wav']['dnsmos-ovrl']] - np.r_[parts(Ja[f'2008arc/{s}__{i}.wav']), Ja[f'2008arc/{s}__{i}.wav']['p808'], Ja[f'2008arc/{s}__{i}.wav']['ovrl']] for i in si], 0) for s in C]); m = np.array([LF['systems'][s] - La['systems'][s] for s in C])
print('makers', len(C), 'sentences', len(si), '| MOS full - arc', dict(zip(C, m.round(2))), '| ear', dict(zip(C, E4(X).round(0))))
P = [r.integers(0, len(m), len(m)) for _ in range(2000)]
for k, f in JD.items():
    e = -f(X); c = np.corrcoef(e, m)[0, 1]; b = np.nanstd([np.corrcoef(e[i], m[i])[0, 1] for i in P]); q = np.mean([np.corrcoef(e, r.permutation(m))[0, 1] >= c for _ in range(4000)]); print('  %-9s correlation of the differences %+.2f +- %.2f (rank %+.2f), by chance p = %.3f; mean difference %+.1f; same sign %d of %d' % (k, c, b, rho(e, m), q, f(X).mean(), (np.sign(e - 0) == np.sign(m)).sum(), len(m)))
u = abs(E4(X)) < 10; print('  |ear| under 10: right sign %d of %d; 10 or more: %d of %d' % (((E4(X) < 0) == (m > 0))[u].sum(), u.sum(), ((E4(X) < 0) == (m > 0))[~u].sum(), (~u).sum()))
print('\n== C4 raw values: rank with MOS, and ear after they are taken away')
def rawm(g): J = json.load(open(f'{H}/scores/{g}.json')); D = {}; [D.setdefault(k.split('/')[1].split('__')[0], []).append([v[q] for q in ('level', 'band', 'hf', 'len', 'quiet')]) for k, v in J.items()]; return np.array([np.mean(D[s], 0) for s in G[g][0]])
R = {g: rawm(g) for g in G}; print('%-8s' % '' + ' '.join('%8s' % g for g in G))
for j, n in enumerate(('level', 'band', 'hf', 'length', 'quiet')): print('%-8s' % n + ' '.join('%8.2f' % rho(R[g][:, j], G[g][1]) for g in G))
def pool(gs, take):
    Y = [np.concatenate([(lambda a: (a - a.mean(0)) / (a.std(0) + 1e-9))(q(g)) for g in gs]) for q in (lambda g: -E4(G[g][2]), lambda g: G[g][1], lambda g: R[g])]
    e, m, Z = Y; return np.corrcoef(*[(v - Z @ np.linalg.lstsq(Z, v, rcond=None)[0]) if take else v for v in (e, m)])[0, 1]
for n, s in (('old', OLD), ('new', NEW), ('2012b', ['2012b'])): print(n, 'pooled Pearson of ear with MOS inside the groups %.2f; level, band, hf, length, pauses taken from both: %.2f' % (pool(s, 0), pool(s, 1)))
print('\n== smoothness between systems: points of ear for 1 dB gv (mov) at equal MOS')
def gvm(g, q): J = json.load(open(f'{H}/scores/{g}.json')); D = {}; [D.setdefault(k.split('/')[1].split('__')[0], []).append(v.get(q, np.nan)) for k, v in J.items()]; return np.array([np.nanmean(D[s]) for s in G[g][0]])
for n, s in (('old', OLD), ('old, English', OLD[:3]), ('old, Mandarin', OLD[3:]), ('new', NEW), ('eight', OLD + NEW)):
    o = []
    for q in ('gv', 'mov'):
        V = {g: gvm(g, q) for g in s}
        def reg(ix, f): c = lambda a: a - a.mean(); Y = np.concatenate([c(f(G[g][2])[ix[g]]) for g in s]); X = np.concatenate([np.c_[c(G[g][1][ix[g]]), c(V[g][ix[g]])] for g in s]); return np.linalg.lstsq(X, Y, rcond=None)[0][1]
        for k in ('ear', 'no utmos'): v = reg({g: np.arange(len(V[g])) for g in s}, JD[k]); b = np.std([reg({g: r.integers(0, len(V[g]), len(V[g])) for g in s}, JD[k]) for _ in range(500)]); o.append('%s %s %+.1f +- %.1f' % (q, k, v, b))
    print('%-14s' % n, ' | '.join(o))
