"""The collar on the neck that the page draws: python3 collar.py <work folder>. After weights.py and neck.mjs, before finish.py. The shirt is draped on the stored skin of the trunk; the neck of the head mesh is up to 10 mm wider.
The collar takes the share of the head of the skin next to it, so that both move together, and it comes out of the neck at rest. Changes b, w and room of shirt-weights.npz. Record: docs/people-body/garments.md, "Collar and neck"."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import drape, weights
from scipy.spatial import cKDTree
import scipy.sparse as sp
OFF = dict(stand=2., leaf=4.5, front=2., yoke=2.)   # least distance from the neck, mm: the leaf lies over the stand
POSES = 'pose-rest', 'pick0', 'pick1', 'pick2', 'pick3', 'pick4', 'pick5'
def neck(W):
    N = json.load(open(W + '/neck.json')); T = np.array(N['index']).reshape(-1, 3); u, T = np.unique(T, return_inverse=True); return np.array(N['pos']).reshape(-1, 3)[u], np.array(N['head'])[u], T.reshape(-1, 3)
def main(W):
    drape.W = weights.W = W; S, _ = drape.make('shirt'); f = W + '/shirt-weights.npz'; Z = dict(np.load(f)); n, T = S['n'], S['T']; rest = np.load(W + '/shirt-rest.npy'); b, w = Z['b'].copy(), Z['w'].copy(); P, head, F = neck(W)
    base = lambda M: weights.raised(rest, Z['lift'], M); room = Z.get('first', Z['room']).copy(); Z['first'] = Z['room'] if 'first' not in Z else Z['first']   # again and again gives the same
    d, k = cKDTree(P).query(rest, k=16); g = np.exp(-(d/12)**2) + 1e-12; share = (head[k]*g).sum(1)/g.sum(1)*(1 - drape.ease(50, 90, d[:, 0])); up = np.where(rest[:, 1] > 1300)[0]; was = (w*(b == 16)).sum(1)
    for i in up:
        w[i][b[i] == 16] = 0; s = w[i].sum()
        if s < 1e-6: b[i, 0], w[i, 0], s = 1, 1, 1
        w[i] *= (1 - share[i])/s
        if share[i] > 1e-4: j = np.where(b[i] == 16)[0]; j = j[0] if len(j) else w[i].argmin(); b[i, j] = 16; w[i, j] = share[i]
        w[i] /= w[i].sum()
    print('share of the head: mean %.3f, now %.3f' % (was[up].mean(), share[up].mean()))
    off = np.zeros(n); area = np.zeros(n)
    for name, o in S['own'].items():
        m = OFF.get(name[:-1])
        if m: off[o] = np.maximum(off[o], m); area[o] = 1
    area = (area > 0) & (rest[:, 1] > 1385) & (d[:, 0] < 40)
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); A = sp.coo_matrix((np.ones(2*len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; A = sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    under = lambda M: ((head[:, None]*(P @ M[16][:, :3].T + 1000*M[16][:, 3]) + (1 - head)[:, None]*(P @ M[1][:, :3].T + 1000*M[1][:, 3])), F)
    before = room.copy(); weights.out_of(under, area, rest, Z['shape'], b, w, Z['kin'], base, A, POSES, room, off); l = np.linalg.norm(room - before, axis=1); print('the collar goes out by %.1f mm at most, %d points over 1 mm' % (l.max(), (l > 1).sum()))
    Z.update(b=b, w=w, room=room); np.savez(f, **Z)
if __name__ == '__main__': main(sys.argv[1])
