"""Step 3 report from the random design (rdesign.py).  python3 rmap-report.py <outdir> [A]
Pair p on sentence i: y = (L(+s) - L(-s)) / 2 (loss: mean of w2v2-base clean and tel, nats per character; and UTMOS22)
= sum over knobs of slope x (setting difference / 2, in steps). Least squares gives every slope per step at the same time;
SE: sandwich estimate with the sentence as the cluster. Writes rmap.json, rmap.md; prints the reliability tests."""
import glob, json, os, sys
import numpy as np
import lossrun, sets, rdesign
from ctcloss import ctc_text

def cache():
    C = {}
    for f in glob.glob(os.path.join(lossrun.WORK, 'cache-r*.jsonl')) + glob.glob(os.path.join(lossrun.WORK, 'cache-p.jsonl')):
        for l in open(f):
            try: r = json.loads(l)
            except ValueError: continue
            if len(r['k'].split('|')[0]) == 20: C[r['k']] = r['v']
    return C

def design(A=0.4, C=None):
    C = C or cache(); T = rdesign.knobs(); K = list(T)
    P = [json.loads(l) for f in sorted(glob.glob(os.path.join(lossrun.WORK, 'pairs-*.jsonl'))) for l in open(f)]
    P = [p for p in P if p['A'] == A]
    one = np.array([t[1] is None or t[2] is None for t in T.values()])
    X = np.array([rdesign.signs(p['r'], p['i'], len(K)) for p in P], float) * A
    X[:, one] /= 2
    # one-sided at the upper end: the step goes down when the sign is negative; the regressor still grows with the knob
    c = lambda f, m: (C.get(f + m) or C[f + m + '|w'])[0]
    L = lambda f: (c(f, '|w2v2-base|clean') + c(f, '|w2v2-base|tel')) / 2
    U = lambda f: C[f + '|utmos22']
    y = np.array([[L(f) for f in p['f']] for p in P]); u = np.array([[U(f) for f in p['f']] for p in P])
    i = np.array([p['i'] for p in P]); w = np.array([len(ctc_text(sets.S150[j])) for j in i], float); w /= w.mean()
    return T, K, X, y, u, i, w

def fit(X, y, g, w=None, ridge=0.0):
    """Weighted least squares with cluster-robust SE; ridge: the prior precision of a slope in units of 1 / residual variance."""
    sw = np.sqrt(w if w is not None else np.ones(len(y)))
    X, y = X * sw[:, None], y * sw
    G = X.T @ X + ridge * np.eye(X.shape[1]); H = np.linalg.inv(G)
    b = H @ X.T @ y; e = y - X @ b
    n, k = X.shape; ug = np.unique(g); M = np.zeros((k, k))
    for q in ug:
        s = X[g == q].T @ e[g == q]; M += np.outer(s, s)
    c = len(ug) / (len(ug) - 1) * (n - 1) / max(1, n - k)
    return b, np.sqrt(np.diag(H @ M @ H) * c), e

if __name__ == '__main__':
    out = sys.argv[1]; A = float(sys.argv[2]) if len(sys.argv) > 2 else 0.4
    T, K, X, Y, U, I, W = design(A)
    y, u = (Y[:, 0] - Y[:, 1]) / 2, (U[:, 0] - U[:, 1]) / 2
    print(len(y), 'pairs on', len(set(I)), 'sentences,', len(K), 'knobs; loss at the design points %.3f, half pair difference sd %.3f; utmos %.3f, sd %.3f' % (Y.mean(), y.std(), U.mean(), u.std()))
    R = {}
    for nm, v in (('loss', y), ('utmos22', u)):
        b, se, e = fit(X, v, I, W); z = b / se
        # variance of the true slopes: mean(b^2 - se^2); signal share of the pair variance
        t2 = max(0, float(np.mean(b ** 2 - se ** 2)))
        rs = []
        G = np.random.default_rng(1); sid = np.array(sorted(set(I)))
        for _ in range(20):
            h = set(G.permutation(sid)[: len(sid) // 2]); m = np.array([j in h for j in I])
            if min(m.sum(), (~m).sum()) < X.shape[1] * 1.3: # halves too small for least squares: the marginal estimate
                f = lambda q: (X[q] * v[q][:, None]).sum(0) / (X[q] ** 2).sum(0)
            else: f = lambda q: np.linalg.lstsq(X[q], v[q], rcond=None)[0]
            rs.append(np.corrcoef(f(m), f(~m))[0, 1])
        r = float(np.mean(rs))
        print('%s: |z| > 2: %d of %d, |z| > 3: %d; mean z^2 %.2f; true slope sd %.4f, median SE %.4f; split-half r %.2f, reliability of the whole map %.2f' % (nm, (abs(z) > 2).sum(), len(z), (abs(z) > 3).sum(), (z ** 2).mean(), t2 ** 0.5, np.median(se), r, 2 * r / (1 + r)))
        R[nm] = {'b': b, 'se': se, 'z': z, 't2': t2, 'r': r}
    res = {k: {'value': T[k][0], 'minus': T[k][1], 'plus': T[k][2], 'range': T[k][3:], 'g': R['loss']['b'][q], 'g_se': R['loss']['se'][q], 'z': R['loss']['z'][q],
               'u': R['utmos22']['b'][q], 'u_se': R['utmos22']['se'][q], 'uz': R['utmos22']['z'][q]} for q, k in enumerate(K)}
    json.dump({'A': A, 'pairs': len(y), 'sentences': len(set(I)), 'knobs': res}, open(os.path.join(out, 'rmap.json'), 'w'), indent=0, default=float)
    L = ['| rank | knob | now | one step | loss slope x 1000 per step | z | UTMOS22 slope x 1000 per step | z |', '|---' * 8 + '|']
    for q, k in enumerate(sorted(K, key=lambda k: -abs(res[k]['z'])), 1):
        s = res[k]; st = (s['plus'] - s['value']) if s['plus'] is not None else s['value'] - s['minus']
        L.append('| %d | %s | %.4g | %.3g | %+.1f +- %.1f | %+.1f | %+.1f +- %.1f | %+.1f |' % (q, k, s['value'], st, 1000 * s['g'], 1000 * s['g_se'], s['z'], 1000 * s['u'], 1000 * s['u_se'], s['uz']))
    open(os.path.join(out, 'rmap.md'), 'w').write('\n'.join(L) + '\n')
    print('\n'.join(L[:int(os.environ.get('TOP', 32))]))
    print('\nby UTMOS22:'); 
    for k in sorted(K, key=lambda k: -abs(res[k]['uz']))[:int(os.environ.get('TOPU', 25))]: print('  %-32s now %.4g  UTMOS22 %+.1f (z %+.1f)  loss %+.1f (z %+.1f)' % (k, res[k]['value'], 1000 * res[k]['u'], res[k]['uz'], 1000 * res[k]['g'], res[k]['z']))
