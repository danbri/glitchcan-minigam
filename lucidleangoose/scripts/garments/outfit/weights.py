"""Bone weights for a draped garment: python3 weights.py <work folder> <jeans|shirt> <movement,movement,...>. The bones of the present clothes near each point may move it; the weights are those that come nearest to the drapes of the movements
(least squares, not negative, sum 1), smooth over the cloth, at most six bones. For the shirt also three shapes for each raised arm (forward 90, up 160, to the side 90 degrees): what the bones cannot do near the armhole. Writes <garment>-weights.npz (b, w, shape) and tells how far the bones miss the drapes and how much cloth is inside the body."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import drape
from drape import make, way, same, over, put
from scipy.optimize import nnls
from scipy.spatial import cKDTree
import scipy.sparse as sp
KEEP, SMOOTH, ROUNDS, MOST = .02, .30, 3, 60.   # pull to the first weights and to the neighbours, m; times over the garment; longest way of a shape, mm

def raise_(M, side):
    """How far a raised upper arm pulls the loose shirt up on its side, mm: the same rule as raise() in outfit.js. side: 0 her right arm, 1 her left arm."""
    C, A = M[1][:, :3], M[(2, 8)[side]][:, :3]; e = np.degrees(np.arccos(np.clip((C.T @ A)[1, 1], -1, 1))); return float(np.interp(e, [25, 90, 160], [0, 50, 85]))
def arm(M, side):
    """How much of each of the three shapes: the same rule as drives() in outfit.js."""
    C, A = M[1][:, :3], M[(2, 8)[side]][:, :3]; d = -(C.T @ A)[:, 1]; e = np.degrees(np.arccos(np.clip(-d[1], -1, 1))); h = np.hypot(d[0], d[2]) + 1e-6; f, s = max(0, d[0])/h, max(0, d[2]*(1 - 2*side))/h; low = np.interp(e, [25, 90, 160], [0, 1, 0]); return np.array([low*f*f, np.interp(e, [90, 160], [0, 1]), low*s*s])
def raised(x, share, M):
    """The shirt at rest, pulled up by the arms."""
    side = np.clip((x[:, 2] + 120)/240, 0, 1); side = side*side*(3 - 2*side); l = share*(raise_(M, 0)*side + raise_(M, 1)*(1 - side)); o = x[:, [0, 2]]/np.linalg.norm(x[:, [0, 2]], axis=1)[:, None]; return x + np.stack([.12*l*o[:, 0], l, .12*l*o[:, 1]], 1)
def fit(kind, names):
    S, G = make(kind); n = S['n']; T = S['T']; rest = np.load('%s/%s-rest.npy' % (W, kind)); Z = np.load('%s/%s.npz' % (W, kind)); B, C = Z['b'].astype(int), Z['w']; bones = np.unique(B[C > .01]); col = np.full(200, -1); col[bones] = np.arange(len(bones))
    first = np.zeros((n, len(bones))); [np.add.at(first, (np.arange(n), col[B[:, k]]), np.where(col[B[:, k]] >= 0, C[:, k], 0)) for k in range(B.shape[1])]
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); A = sp.coo_matrix((np.ones(2*len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; A = sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(4): first = .5*first + .5*(A @ first)
    first /= first.sum(1)[:, None]; may = first.copy()
    for _ in range(12): may = np.maximum(may, .9*(A @ may))
    X = []; Y = []; U = []; share = np.zeros(n); hold = np.zeros(n)
    if kind == 'shirt':   # The arms pull the whole shirt up. Bones cannot do this: the page does it with one number for each arm, and the weights are for what is left near the armhole.
        for k, o in S['own'].items():
            if k[:4] in ('fron', 'back'): share[o] = 1 - drape.ease(1060, 1300, rest[o, 1])
        seam = drape.near_edge(S, [(p + s, ['arm']) for p in ('front', 'yoke', 'back') for s in 'RL']) < 3; far = cKDTree(rest[seam]).query(rest)[0]; trunk = np.zeros(n, bool); [trunk.__setitem__(o, True) for k, o in S['own'].items() if k[:4] not in ('slee', 'turn')]; hold = drape.ease(25, 190, far)   # a loose sleeve also slides on the arm in the drape: away from the armhole it stays at its place on the arm
    for name in names:
        i = 0
        while os.path.exists('%s/way-%s-%d.json' % (W, name, i + 1)): i += 1
        M, lo, tr, ar = way(name, i); f = '%s/%s-%s.npy' % (W, kind, name); y = np.load(f) if os.path.exists(f) else None
        if y is None: continue
        x = raised(rest, share, M) if kind == 'shirt' else rest
        if name[:4] in ('arms', 'side'): t = hold[:, None]; y = y*(1 - t) + np.where(trunk[:, None], put(M, np.full((n, 1), 1), np.ones((n, 1)), x), sum(first[:, [k]]*((M[b][:, :3] @ x.T).T + 1000*M[b][:, 3]) for k, b in enumerate(bones)))*t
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
    o = np.argsort(-w, 1)[:, :6]; v = np.take_along_axis(w, o, 1); v /= v.sum(1)[:, None]; b = bones[o]; shape = np.zeros((n, 3, 3)); left = rest[:, 2] < 0
    if kind == 'shirt':
        for k, name in enumerate(('arms90', 'arms160', 'sides90')):
            i = names.index(name); M = U[i][1]; q = drape.back(M, b, v, Y[:, i]) - raised(rest, share, M); q *= (1 - hold)[:, None]*drape.ease(12, 40, np.abs(rest[:, 2]))[:, None]
            for _ in range(5): q = .4*q + .6*(A @ q)
            l = np.linalg.norm(q, axis=1)[:, None]; shape[:, k] = q*np.minimum(1, MOST/np.maximum(l, 1e-9))
    np.savez('%s/%s-weights.npz' % (W, kind), b=b, w=v, shape=shape)
    L = drape.layers(kind, S); jr = np.load(W + '/jeans-rest.npy') if kind == 'shirt' else None
    for (name, M, lo, tr, ar), y in zip(U, Y.transpose(1, 0, 2)):
        x = raised(rest, share, M) if kind == 'shirt' else rest; x = x + np.einsum('nk,nki->ni', np.where(left[:, None], arm(M, 1), arm(M, 0)), shape); p = put(M, b, v, x); d = np.linalg.norm(p - y, axis=1); inside = lambda q: np.minimum(*[np.where(L[:, k] >= 0, drape.sample_all(g, lo, q), 99) for k, g in enumerate((tr, ar))])
        q = inside(p); z = inside(y); print('%-10s from the drape: mean %5.1f, 95 %% under %5.1f mm | inside the body %4.1f %%, deepest %5.1f mm (drape %4.1f %%)' % (name, d.mean(), np.percentile(d, 95), 100*(q < 0).mean(), max(0, -q.min()), 100*(z < 0).mean()), flush=True); np.save('%s/%s-%s-bones.npy' % (W, kind, name), p)
if __name__ == '__main__':
    W = drape.W = sys.argv[1]; fit(sys.argv[2], sys.argv[3].split(','))
