"""Drapes the orchard outfit on her stored form: python3 drape.py <work folder> <jeans|shirt> <movement> [movement ...]. Before: ways.mjs in the same folder. Writes <garment>-<movement>.npy (places, mm) and the pattern <garment>.npz.
rest: from the start pose, where the pieces are sewn together; every other movement starts from the result of the pose it comes from (FROM)."""
import sys, os, json, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from patterns import shirt, jeans, sew
from cloth import Garment, material, run, pairs, sample
from forms import grids, only, onto
import view
W = sys.argv[1] if __name__ == '__main__' else None
FROM = {'armR160': 'armR90', 'elbowR120': 'elbowR60'}
LINEN = material(165, 9000, 6500, 700, 2.4e-5, 2.5); DENIM = material(420, 14000, 2600, 1800, 2.6e-4, 3.0)
GAPS = dict(shirt=10., jeans=10.)
def way(name, i):
    """Bones and grids of one step; the grids stay in the folder."""
    f = '%s/way-%s-%d.json' % (W, name, i); J = json.load(open(f)); c = f[:-4] + 'npz'
    if not os.path.exists(c) or os.path.getmtime(c) < os.path.getmtime(f): lo, h, a, b = grids(J['shapes']); np.savez(c, lo=lo, trunk=a, arms=b)
    Z = np.load(c); return np.array(J['M']).reshape(-1, 3, 4), Z['lo'].astype(float), Z['trunk'], Z['arms']
def same(ways):
    """The grids of a movement on one common block."""
    lo = np.min([w[1] for w in ways], 0); hi = np.max([w[1] + 5*(np.array(w[2].shape) - 1) for w in ways], 0); n = np.round((hi - lo)/5).astype(int) + 1; out = []
    for M, l, a, b in ways:
        o = np.round((l - lo)/5).astype(int); r = []
        for g in (a, b): q = np.full(n, 120., np.float32); q[tuple(slice(o[k], o[k] + g.shape[k]) for k in range(3))] = g; r.append(q)
        out.append((M, r))
    return lo, out
def put(M, bone, wt, x): return np.einsum('nk,nkij,nj->ni', wt, M[bone][:, :, :, :3], x) + np.einsum('nk,nki->ni', wt, M[bone][:, :, :, 3])*1000
def back(M, bone, wt, y):
    A = np.einsum('nk,nkij->nij', wt, M[bone][:, :, :, :3]); t = np.einsum('nk,nki->ni', wt, M[bone][:, :, :, 3])*1000; return np.linalg.solve(A, (y - t)[:, :, None])[:, :, 0]
def carried():
    """Bones of a point of the garment: those of the nearest point of the present clothes, made smooth."""
    m = json.load(open(W + '/mesh.json')); part = np.array(m['part']); return np.array(m['pos']).reshape(-1, 3)*1000, np.array(m['bone']).reshape(-1, 6), np.array(m['wt']).reshape(-1, 6), part
def report(G, x, name):
    u, v, s = G.strain(x); print('%-14s weft %+.1f/%+.1f/%+.1f %%  warp %+.1f/%+.1f/%+.1f %%  bias %.1f %% (1, 50, 99 %%)' % (name, *(100*np.percentile(u, [1, 50, 99])), *(100*np.percentile(v, [1, 50, 99])), 100*np.percentile(np.abs(s), 99)), flush=True)
