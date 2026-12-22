"""Slopes of the knobs from the designs of several voices together: slope of voice v = common part + own part, ridge on both.
  python3 pool.py test <voice,...>      held-out tests (sentences not in the fit): own data, all voices, with the man's old design
Used by vstep.py. The man's design (research/loss-20261221, at his old setting) is read from <work>/../man (cache, pairs, d.npz of
estimator-test.py). Why: the man's slopes predict the woman's design as well as her own (see the record)."""
import json, os, sys
import numpy as np
import common as c

def stack(voices, man=True):
    """{voice: dict(X, y, s (sentence text id), uX, uy, us, na)} on one list of knobs."""
    import vstep
    d = {v: vstep.load(v) for v in voices}; K = list(dict.fromkeys(k for v in voices for k in d[v]['K'])); ix = {k: i for i, k in enumerate(K)}
    S = c.SETS['design']; o = {}
    def wide(X, ks):
        Z = np.zeros((len(X), len(K))); m = [q for q, k in enumerate(ks) if k in ix]; Z[:, [ix[ks[q]] for q in m]] = X[:, m]; return Z
    for v in voices:
        e = d[v]; o[v] = dict(X=wide(e['X'], e['K']), y=np.clip(e['y'], -2, 2), raw=e['y'], s=e['g'], uX=wide(e['uX'], e['K']), uy=e['uy'], us=e['ui'], na=wide(e['na'][None], e['K'])[0])
    if man:
        m = np.load(os.path.join(c.WORK, '../man/d.npz')); T = {t: i for i, t in enumerate(S)}
        # sentence ids of the man: his design used indices of the old 150; the same text gets the same id
        id_ = lambda g: np.array([T.get(c.r3.S150[i], 1000 + i) for i in g]); ks = list(m['K'])
        o['man'] = dict(X=wide(m['X'], ks), y=np.clip(m['y'], -2, 2), raw=m['y'], s=id_(m['g']), uX=wide(m['uX'], ks), uy=m['uy'], us=id_(m['ui']), na=wide(m['n_act'][None], ks)[0])
    return K, o

def grams(o, keep, utmos=False):
    X, y, s = ('uX', 'uy', 'us') if utmos else ('X', 'y', 's'); r = {}
    for v, e in o.items():
        m = keep(e[s]); A = e[X][m]; r[v] = (A.T @ A, A.T @ e[y][m])
    return r

def solve(G, w, lam, tau):
    """{voice: slopes}: common part (ridge lam x w) + own part (ridge lam x tau x w)."""
    V = list(G); n = len(w); P = 0; q = 0; back = {}
    for v in V:  # eliminate the own parts one voice at a time
        A, r = G[v]; D = np.linalg.solve(A + np.diag(lam * tau * w), np.column_stack([A, r])); back[v] = D
        P = P + A - A @ D[:, :n]; q = q + r - A @ D[:, n]
    b0 = np.linalg.solve(P + np.diag(lam * w), q)
    return {v: b0 + back[v][:, n] - back[v][:, :n] @ b0 for v in V}

def held(o, voice, voices, w, lam, tau, utmos=False, reps=2):
    X, y, s = ('uX', 'uy', 'us') if utmos else ('X', 'raw', 's'); e = o[voice]; ids = np.unique(e[s]); p, pn = np.zeros(len(e[y])), np.zeros(len(e[y])); sub = {v: o[v] for v in voices}
    for r in range(reps):
        sid = np.random.default_rng(r).permutation(ids)
        for f in range(5):
            out = sid[f::5]; b = solve(grams(sub, lambda g: ~np.isin(g, out), utmos), w, lam, tau)[voice]; m = np.isin(e[s], out); q = e[X][m] @ b
            p[m] += q / reps; pn[m] += q / np.sqrt((b * b * w).sum()) / reps
    z = np.array([(pn[e[s] == i] * e[y][e[s] == i]).sum() for i in ids]); return float((p * e[y]).sum() / (p * p).sum()), float(z.mean() / (z.std(ddof=1) / len(z) ** 0.5)), float(1000 * z.sum() / len(p))

if __name__ == '__main__':
    vs = sys.argv[2].split(','); K, o = stack(vs); na = np.maximum(sum(o[v]['na'] for v in vs) / len(vs), 1); W = na / na.mean(); ones = np.ones(len(K))
    for v in vs:
        print(v, 'rows', len(o[v]['y']))
        for lab, use in (('own', [v]), ('voices', vs), ('voices + man', vs + ['man'])):
            if len(use) == 1 and lab != 'own': continue
            for lam in (30, 100, 300):
                print('  %-13s ridge %4d ' % (lab, lam), '  '.join('tau %g: loss share %.2f z %.1f gain %.1f' % (t, *held(o, v, use, W, lam, t)) for t in ((1e6,) if lab == 'own' else (3, 10, 30))), flush=True)
            print('  %-13s UTMOS22 ' % lab, '  '.join('tau %g: %.2f z %.1f' % (t, *held(o, v, use, ones, 30, t, True)[:2]) for t in ((1e6,) if lab == 'own' else (3, 10, 30))), flush=True)
