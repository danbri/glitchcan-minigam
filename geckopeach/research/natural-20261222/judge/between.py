#!/usr/bin/env python3
"""Sections 2 and 3a of README.md: how well does each judge order systems, and does its error go with variation?   python3 between.py [groups ...]"""
import sys; from ana import *
G = sys.argv[1:] or [g for g in DIRTY + ['2019'] + CLEAN if os.path.exists(f'{H}/scores/{g}.json')]
SIGN = dict(near6=-1, near9=-1, fault7=-1, utmos=-1, ear=-1); QM = ['ear'] + PART + ['no near6', 'no near9', 'no fault7', 'no utmos', 'dnsmos-sig', 'dnsmos-ovrl', 'dnsmos-p808', 'pro', 'distill', 'gv', 'mov', 'fine']
def q(M, k):
    if k.startswith('no '): return -np.mean([M[p] for p in PART if p != k[3:]], 0)
    return SIGN.get(k, 1) * M[k]
D = {g: load(g) for g in G}; N = {g: load(g, True) for g in G}
SETS = [('not clean', [g for g in G if g in DIRTY]), ('2019', [g for g in G if g == '2019']), ('clean', [g for g in G if g in CLEAN + CLOSED])]; SETS = [s for s in SETS if s[1]]
rs = np.random.default_rng(5); IX = [{g: rs.integers(0, len(D[g][1]), len(D[g][1])) for g in G} for _ in range(1000)]
FN = dict(rank=lambda a, m: spear(a, m), pairs=lambda a, m: pairs(a, m), low=lambda a, m: pairs(a, m, .25, 3.0))
print('systems:', {g: len(D[g][1]) for g in G})
for nm, f in FN.items():
    print(f'\n== {nm} (no real speech)'); print('%-12s' % '' + ' '.join('%6s' % g for g in G) + '   ' + '   '.join('%-14s' % s for s, _ in SETS) + ' minus ear: ' + ' '.join(s for s, _ in SETS))
    base = {}
    for k in QM:
        v = {g: f(q(D[g][2], k), D[g][1]) for g in G}; b = {g: np.array([f(q(D[g][2], k)[i[g]], D[g][1][i[g]]) for i in IX]) for g in G}; o = []; d = []
        for s, gs in SETS:
            m, z = np.nanmean([v[g] for g in gs]), np.nanmean([b[g] for g in gs], 0); base.setdefault(s, (m, z)); o.append('%5.2f +- %4.2f ' % (m, np.nanstd(z))); d.append('%+.3f +- %.3f' % (m - base[s][0], np.nanstd(z - base[s][1])))
        print('%-12s' % k + ' '.join('%6.2f' % v[g] for g in G) + '   ' + '   '.join(o) + '   ' + '   '.join(d))
print('\n== rank with the real speech:', {k: {g: round(spear(q(N[g][2], k), N[g][1]), 2) for g in G} for k in ['ear'] + PART})
print('\n== 3a. judge (ear x 100, higher = worse) = group + b MOS + c variation, no real speech; c in points for 1 dB more variation, SE by bootstrap over systems')
def reg(k, x, gs, ix=None, extra=()):
    Y, X = [], []
    for g in gs:
        S, m, M = D[g]; i = np.arange(len(m)) if ix is None else ix[g]; c = lambda a: a[i] - a[i].mean(); Y.append(c(M[k] if k in SIGN else -M[k] * 100)); X.append(np.stack([c(m), c(m ** 2 if 'sq' in extra else m * 0)] + [c(M[z]) for z in x], 1))
    X = np.concatenate(X); return np.linalg.lstsq(X, np.concatenate(Y), rcond=None)[0][2:]
for s, gs in SETS + [('all but 2019', [g for g in G if g != '2019'])]:
    print(f'-- {s} ({sum(len(D[g][1]) for g in gs)} systems)')
    for k in ['ear'] + PART + ['dnsmos-sig', 'pro', 'distill']:
        o = []
        for x in ('gv', 'gvlo', 'gvmid', 'gvhi', 'mov', 'fine'): c = reg(k, [x], gs)[0]; b = np.std([reg(k, [x], gs, i)[0] for i in IX[:400]]); o.append('%s %+6.1f +- %4.1f%s' % (x, c, b, '*' if abs(c) > 2 * b else ' '))
        print('%-11s' % k, '  '.join(o))
print('\nspread of system means (SD in a group, dB):', {x: round(np.mean([D[g][2][x].std() for g in G]), 2) for x in ('gv', 'gvlo', 'gvmid', 'gvhi', 'mov', 'fine')})
print('rank of variation with MOS:', {x: {g: round(spear(D[g][2][x], D[g][1]), 2) for g in G} for x in ('gv', 'mov', 'fine')})
print('real speech minus the mean of the systems, dB:', {x: {g: round(float(N[g][2][x][N[g][0].index(NAT.get(g, 'A'))] - D[g][2][x].mean()), 2) for g in G if not g.startswith('ttsds')} for x in ('gv', 'mov', 'fine')})
