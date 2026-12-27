"""Detector of real speech on the layers of HuBERT base, and the distance to the nearest real frame.  python3 detect.py <signal dir>     (rules L2, L3 of README.md, third cheap test)
Learned: recordings of det-ids.txt against tr/w574 and tr/k8 (the same sentences). Features of a sentence: mean and ln spread of each value. Ridge logistic line for each layer (penalty by 5 folds over sentences)."""
import sys, json, pickle, glob
W = sys.argv[1] + '/'; sys.argv = ['x', 'dist', W + 'data-rel2.pkl']
from layers import *
import order as O
D = pickle.load(open(W + 'data-rel2.pkl', 'rb')); I = open(W + 'det-ids.txt').read().strip().split(','); P = load(W + 'hubert/pytorch_model.bin'); z = np.load(W + 'stats.npz'); M = [(jnp.asarray(z[f'm{j}']), jnp.asarray(1 / (z[f's{j}'] + .1 * np.median(z[f's{j}'])))) for j in range(20)]; NL = (7, 9, 11, 13)
f = jax.jit(lambda P, x, n: (lambda F: ([jnp.concatenate([m, jnp.log(jnp.sqrt((h ** 2 * w).sum(0) - m ** 2 + 1e-4))]) for h, w in F for m in [(h * w).sum(0)]], [F[j][0] for j in NL], F[13][1]))([(((h[0] - m) * s), (lambda q: (q / q.sum())[:, None])((jnp.arange(nf) < nf * n / L).astype(jnp.float32))) for h, (m, s), nf in zip(feats(P, x[None]), M, NF_)]))
rd = lambda p: sf.read(p)[0]
def fe(x, n): a, b, w = f(P, fit(x), n); k = int((np.asarray(w)[:, 0] > 0).sum()); return [np.asarray(v) for v in a], [np.asarray(v)[:k] for v in b]
TR = {k: [fe(D[i]['x'] if k == 'rec' else rd(f'{W}tr/{k}/{i}.wav'), len(D[i]['x'])) for i in I] for k in ('rec', 'w574', 'k8')}; print('training sounds', {k: len(v) for k, v in TR.items()}, flush=True)
def line(X, y, c, w, it=300):
    """logistic, ridge c, weights w; Newton in the space of the samples"""
    K_ = X @ X.T; a = np.zeros(len(y)); b = 0.
    for _ in range(30): e = K_ @ a + b; p = 1 / (1 + np.exp(-e)); r = np.maximum(p * (1 - p), 1e-4) * w; t = e + (y - p) * w / r; A = np.block([[K_ + np.diag(c / r), np.ones((len(y), 1))], [np.ones((1, len(y))), np.zeros((1, 1))]]); s = np.linalg.solve(A, np.r_[t, 0]); a, b = s[:-1], s[-1]
    return X.T @ a, b
DET = []; n = len(I); y = np.r_[np.ones(n), np.zeros(2 * n)]; w = np.r_[np.full(n, 1.), np.full(2 * n, .5)]; g = np.tile(np.arange(n) % 5, 3)
for j in range(20):
    X = np.stack([v[0][j] for k in ('rec', 'w574', 'k8') for v in TR[k]]); m, s = X.mean(0), X.std(0) + 1e-3; Z = (X - m) / s / X.shape[1] ** .5; best = None
    for c in (.001, .01, .1, 1.):
        q = np.zeros(len(y)); 
        for v in range(5): a, b = line(Z[g != v], y[g != v], c, w[g != v]); q[g == v] = Z[g == v] @ a + b
        l = (np.log1p(np.exp(-np.clip(np.where(y > 0, q, -q), -500, 500))) * w).sum() / w.sum(); acc = np.mean((q > 0) == (y > 0)); best = min(best or (9, 0, 0), (l, c, acc))
    a, b = line(Z, y, best[1], w); DET.append((m, s, a, b, best))
print('detector, held-out sentences of the training list, right:', ' '.join('%.2f' % d[4][2] for d in DET), flush=True)
BK = [jnp.asarray(np.concatenate([v[1][q] for v in TR['rec']])) for q in range(len(NL))]; nr = jax.jit(lambda h, b: jnp.sqrt(jnp.maximum(((h ** 2).sum(1)[:, None] + (b ** 2).sum(1)[None] - 2 * h @ b.T).min(1), 0) / h.shape[1]).mean())
np.savez(W + 'det.npz', **{f'{k}{j}': np.float32(v) for j, d in enumerate(DET) for k, v in zip('msab', d[:4])})
T = {}
for k, p in O.nm.items():
    if k in O.OUR + ['rec', 'world', 'freq20', 'time80']: T[k] = {}
    else: continue
    for i in O.I:
        if not os.path.exists(f'{p}/{i}.wav'): continue
        a, h = fe(rd(f'{p}/{i}.wav'), len(D[i]['x'])); O.J[p][i]['det'] = [-float((v - m) / s / len(v) ** .5 @ q + b) for v, (m, s, q, b, _) in zip(a, DET)]; O.J[p][i]['near'] = [0.] * 20
        for q, j in enumerate(NL): O.J[p][i]['near'][j] = float(nr(jnp.asarray(np.pad(h[q], ((0, 174 - len(h[q])), (0, 0)), 'edge')), BK[q]))
json.dump({p: {i: {k: np.round(d[k], 4).tolist() for k in ('det', 'near') if k in d} for i, d in v.items()} for p, v in O.J.items()}, open(W + 'det.json', 'w'))
from order import *
S = {q: l2('spec', 0, q) for q in (0, 4)}; f_ = lambda v: '%.0f +- %.0f%s' % (100 * np.nanmean(v), 100 * se(v), '*' if np.nanmean(v) > 2 * se(v) else ' '); mean = lambda k, m, j: np.mean([O.J[O.nm[k]][i][m][j] for i in O.J[O.nm[k]] if m in O.J[O.nm[k]][i]])
print('measure        as ear, minus spectral | as UTMOS22, minus spectral | fits minus w574 (mean +- SE, farther on)            | means: rec world k8 k2 w574 y574 n400 k9 k12')
for m, js in (('det', range(20)), ('near', NL)):
    for j in js:
        q = []
        for k in ('fit-src', 'fit-mouth'): d = np.array([O.J[O.nm[k]][i][m][j] - O.J[O.nm['w574']][i][m][j] for i in O.J[O.nm[k]]]); q.append('%+.2f +- %.2f (%d/%d)' % (d.mean(), se(d), (d > 0).sum(), len(d)))
        a, u = l2(m, j, 0), l2(m, j, 4); print('%-13s' % f'{N[j]} {m}', f_(a), f_(a - S[0]), '|', f_(u), f_(u - S[4]), '|', '  '.join(q), '|', ' '.join('%.2f' % mean(k, m, j) for k in ('rec', 'world', 'k8', 'k2', 'w574', 'y574', 'n400', 'k9', 'k12')))
