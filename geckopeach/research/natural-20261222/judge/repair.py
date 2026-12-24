#!/usr/bin/env python3
"""Section 4 of README.md: other weights for the judge, fitted on the open groups, leave one group out.   python3 repair.py            (never loads a closed group)"""
from ana import *; from scipy.optimize import nnls
O = [g for g in DIRTY + CLEAN if os.path.exists(f'{H}/scores/{g}.json')]; D = {g: load(g) for g in O}; CL = [g for g in O if g in CLEAN]
GV0 = None   # usual gv of real speech: mean of the real voices of the open groups (set below)
R = {g: load(g, True) for g in O if not g.startswith('ttsds')}; GV0 = float(np.mean([M['gv'][S.index(NAT.get(g, 'A'))] for g, (S, m, M) in R.items()]))
def col(M, k):   # each column: higher = better, about MOS sized
    if k in PART: return -M[k] / 100
    if k == 'miss': return -np.maximum(0, GV0 - M['gv'])
    return M[k]
CAND = {'ear': None, '1 weights': (['near6', 'near9', 'fault7'], ['utmos']), '2 no utmos': (['near6', 'near9', 'fault7'], []), '3 ear+miss': 'miss', '4 weights+miss': (['near6', 'near9', 'fault7', 'miss'], ['utmos']),
        '5 weights+dnsmos': (['near6', 'near9', 'fault7', 'dnsmos-ovrl'], ['utmos']), '8 weights+p808': (['near6', 'near9', 'fault7', 'dnsmos-p808'], ['utmos']), '6 fault7+utmos': (['fault7'], ['utmos']), '7 weights+distill': (['near6', 'near9', 'fault7'], ['utmos', 'distill']), 'utmos alone': ([], ['utmos']), 'distill alone': ([], ['distill'])}
def ls(cols, gs, ix):
    A, b = [], []
    for g in gs:
        i = ix[g] if ix else np.arange(len(D[g][1])); m = D[g][1][i]; w = len(i) ** -.5; X = np.stack([c(D[g][2])[i] for c in cols], 1); A.append((X - X.mean(0)) * w); b.append((m - m.mean()) * w)
    return nnls(np.concatenate(A), np.concatenate(b))[0]
def fit(c, gs, ix=None):
    """weights {part: w}; first the parts that no rating touched on all groups, then the others against their sum on the clean groups"""
    if c is None: return {p: .25 for p in PART}
    if c == 'miss':
        e = lambda M: np.mean([col(M, p) for p in PART], 0); w = ls([e, lambda M: col(M, 'miss')], gs, ix); return {**{p: .25 for p in PART}, 'miss': w[1] / max(w[0], 1e-6)}
    a, u = c; w = dict(zip(a, ls([lambda M, k=k: col(M, k) for k in a], gs, ix))) if a else {}
    if u:
        q = [lambda M: sum(w[k] * col(M, k) for k in a)] if a else []; v = ls(q + [lambda M, k=k: col(M, k) for k in u], [g for g in gs if g in CL], ix); w = {k: x * v[0] for k, x in w.items()}; w.update(zip(u, v[len(q):]))
    return w
def val(w, M): return sum(x * col(M, k) for k, x in w.items())
if __name__ == '__main__':
    print('open groups', O, 'usual gv of real speech %.2f dB' % GV0); r = np.random.default_rng(3); IX = [{g: r.integers(0, len(D[g][1]), len(D[g][1])) for g in O} for _ in range(300)]; base = None
    for f, nm in ((spear, 'rank'), (pairs, 'pairs')):
        print(f'\n{nm}: each group scored with weights that did not see it'); print('%-18s' % '' + ' '.join('%6s' % g for g in O) + '    clean            minus ear        six years        minus ear')
        for n, c in CAND.items():
            W = {g: fit(c, [q for q in O if q != g]) for g in O}; v = {g: f(val(W[g], D[g][2]), D[g][1]) for g in O}; B = {g: np.array([f(val(W[g], D[g][2])[i[g]], D[g][1][i[g]]) for i in IX]) for g in O}
            m = lambda gs: (np.mean([v[g] for g in gs]), np.nanmean([B[g] for g in gs], 0)); a = [m(CL), m([g for g in O if g not in CL])]
            if n == 'ear': base = a
            print('%-18s' % n + ' '.join('%6.2f' % v[g] for g in O) + '  ' + '   '.join('%5.2f +- %4.2f   %+.3f +- %.3f' % (x[0], np.nanstd(x[1]), x[0] - b[0], np.nanstd(x[1] - b[1])) for x, b in zip(a, base)))
    I = {g: inside(g) for g in O if g not in ('2016', 'ttsdsA')}; print('\ninside a system (within.py): correlation with the rating, weights that did not see the group')
    def rest(w, M): return sum(x * (-M[k] / 100 if k in PART else M[k]) for k, x in w.items())
    for n, c in CAND.items():
        W = {g: fit(c, [q for q in O if q != g]) for g in I}; z = {g: rest({k: x for k, x in W[g].items() if k != 'miss'}, I[g][2]) for g in I}; print('%-18s' % n + ' '.join('%s %.2f ' % (g, np.corrcoef(z[g], I[g][1])[0, 1]) for g in I) + ('(without the term miss)' if 'miss' in n else ''))
    print('\nweights from all open groups (sum of the parts of the ear = 1), SE by bootstrap over systems')
    for n, c in CAND.items():
        if c is None: continue
        def nz(w): t = sum(w.get(p, 0) for p in PART) or 1; return {k: x / t for k, x in w.items()}
        w = nz(fit(c, O)); b = [nz(fit(c, O, i)) for i in IX[:100]]; print('%-18s' % n, {k: '%.2f +- %.2f' % (x, np.std([q[k] for q in b])) for k, x in w.items()})
