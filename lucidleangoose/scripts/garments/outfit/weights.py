"""Bone weights for a draped garment: python3 weights.py <work folder> <jeans|shirt> <movement,movement,...>. The bones of the present clothes near each point may move it; the weights are those that come nearest to the drapes of the movements
(least squares, not negative, sum 1), smooth over the cloth, at most six bones. Writes <garment>-weights.npz (b, w) and tells how far the bones miss the drapes and how much cloth is inside the body."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import drape
from drape import make, way, same, over, put
from scipy.optimize import nnls
from scipy.spatial import cKDTree
import scipy.sparse as sp
KEEP, SMOOTH, ROUNDS, OUT = .02, .30, 3, 3.   # pull to the first weights and to the neighbours, m; times over the garment; a drape inside the picture of the bones counts more: factor for the way out of the body

def fit(kind, names):
    S, G = make(kind); n = S['n']; T = S['T']; rest = np.load('%s/%s-rest.npy' % (W, kind)); Z = np.load('%s/%s.npz' % (W, kind)); B, C = Z['b'].astype(int), Z['w']; bones = np.unique(B[C > .01]); col = np.full(200, -1); col[bones] = np.arange(len(bones))
    first = np.zeros((n, len(bones))); [np.add.at(first, (np.arange(n), col[B[:, k]]), np.where(col[B[:, k]] >= 0, C[:, k], 0)) for k in range(B.shape[1])]
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); A = sp.coo_matrix((np.ones(2*len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; A = sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(4): first = .5*first + .5*(A @ first)
    first /= first.sum(1)[:, None]; may = first.copy()
    for _ in range(12): may = np.maximum(may, .9*(A @ may))
    M0 = way('rest', 16)[0]; X = []; Y = []; U = []
    x = rest
    for name in names:
        i = 0
        while os.path.exists('%s/way-%s-%d.json' % (W, name, i + 1)): i += 1
        M, lo, tr, ar = way(name, i); f = '%s/%s-%s.npy' % (W, kind, name); y = np.load(f) if os.path.exists(f) else None
        if y is None: continue
        X.append(np.stack([(M[b][:, :3] @ x.T).T + 1000*M[b][:, 3] for b in bones], 1)); Y.append(y)   # n, bones, 3
        U.append((name, M, lo, tr, ar))
    X = np.stack(X, 1); Y = np.stack(Y, 1); w = first.copy(); mean = first
    for r in range(ROUNDS):
        near = mean if r == 0 else (A @ w); new = np.zeros_like(w)
        for i in range(n):
            k = np.where(may[i] > .004)[0]; k = k[np.argsort(-may[i, k])][:14]; a = X[i][:, k].transpose(0, 2, 1).reshape(-1, len(k))/1000; b = Y[i].reshape(-1)/1000; q = np.eye(len(k)); s = SMOOTH if r else KEEP*4
            a = np.concatenate([a, KEEP*q, s*q, np.full((1, len(k)), 30.)]); b = np.concatenate([b, KEEP*first[i, k], s*near[i, k], [30.]]); new[i, k] = nnls(a, b)[0]
        w = new/new.sum(1)[:, None]
    for _ in range(2): w = .5*w + .5*(A @ w)
    o = np.argsort(-w, 1)[:, :6]; v = np.take_along_axis(w, o, 1); v /= v.sum(1)[:, None]; b = bones[o]; np.savez('%s/%s-weights.npz' % (W, kind), b=b, w=v)
    L = drape.layers(kind, S); jr = np.load(W + '/jeans-rest.npy') if kind == 'shirt' else None
    for (name, M, lo, tr, ar), y in zip(U, Y.transpose(1, 0, 2)):
        p = put(M, b, v, rest); d = np.linalg.norm(p - y, axis=1); inside = lambda q: np.minimum(*[np.where(L[:, k] >= 0, drape.sample_all(g, lo, q), 99) for k, g in enumerate((tr, ar))])
        q = inside(p); z = inside(y); print('%-10s from the drape: mean %5.1f, 95 %% under %5.1f mm | inside the body %4.1f %%, deepest %5.1f mm (drape %4.1f %%)' % (name, d.mean(), np.percentile(d, 95), 100*(q < 0).mean(), max(0, -q.min()), 100*(z < 0).mean()), flush=True); np.save('%s/%s-%s-bones.npy' % (W, kind, name), p)
if __name__ == '__main__':
    W = drape.W = sys.argv[1]; fit(sys.argv[2], sys.argv[3].split(','))
