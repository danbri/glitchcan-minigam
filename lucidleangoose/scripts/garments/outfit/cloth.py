"""A cloth solver for the drape, away from the page: small steps, one round of position constraints in each (extended position based dynamics). Each triangle keeps its length along and across the weave and its angle,
each inner edge resists bending (quadratic bending energy). Contact: distance on a grid, with dry friction; the form moves between two grids. Lengths mm, time s, mass g/mm2, so a force is in uN."""
import numpy as np
from numba import njit

def material(gram, warp, weft, bias, bend, thick):
    """gram: g for each m2. warp, weft, bias: N for each m of width at a stretch of 1. bend: N m, thick: how far the cloth lies off the form, mm."""
    return dict(m=gram*1e-6, k=np.array([weft, warp, bias])*1e3, b=bend*1e9, thick=thick)   # N/m -> uN/mm = 1e3; N m -> uN mm = 1e9

class Garment:
    """T: triangles, flat: their corners in the pattern (warp along y), mat: material, stiff: factor on the bending for each triangle, dense: factor on the mass; grow: how much longer the cloth is than its pattern, across and along; crease(t, u): does the edge between two triangles fold freely."""
    def __init__(self, n, T, flat, mat, stiff=None, dense=None, grow=None, crease=None):
        self.n, self.T, self.mat = n, T.astype(np.int64), mat; E = np.stack([flat[:, 1] - flat[:, 0], flat[:, 2] - flat[:, 0]], 2); self.area = np.abs(np.linalg.det(E))/2; self.D = np.linalg.inv(E)
        if grow is not None: self.D = self.D/(1 + grow)[:, None, :]
        s = np.ones(len(T)) if stiff is None else stiff; d = np.ones(len(T)) if dense is None else dense; m = np.zeros(n); np.add.at(m, T.ravel(), np.repeat(self.area*mat['m']*d/3, 3)); self.w = 1/np.maximum(m, m[m > 0].min()*.3); self.m = m
        side = {}; H = []
        for t, (a, b, c) in enumerate(self.T):
            for i, j, k in ((a, b, c), (b, c, a), (c, a, b)):
                q = (min(i, j), max(i, j))
                if q in side: H.append((*q, side[q][0], k, side[q][1], t))
                else: side[q] = (k, t)
        H = np.array(H); L = lambda t, i, j: np.linalg.norm(flat[t, idx(T, t, i)] - flat[t, idx(T, t, j)], axis=1)
        cot = lambda t, o, i, j: cotan(flat[t, idx(T, t, o)], flat[t, idx(T, t, i)], flat[t, idx(T, t, j)])
        i, j, k, l, s0, s1 = H.T; c03, c04 = cot(s0, i, j, k), cot(s1, i, j, l); c01, c02 = cot(s0, j, i, k), cot(s1, j, i, l)   # Bergou et al. 2006
        self.H = np.stack([i, j, k, l], 1); self.Hw = np.stack([c01 + c02, c03 + c04, -c01 - c03, -c02 - c04], 1); lim = np.abs(self.Hw).max(1); self.Hw *= np.minimum(1, 6/lim)[:, None]
        self.Hk = 3/(self.area[s0] + self.area[s1])*mat['b']*np.sqrt(s[s0]*s[s1]); self.Hk *= 1 if crease is None else ~crease(s0, s1)
        r = np.random.default_rng(1); self.orderT = r.permutation(len(T)); self.orderH = r.permutation(len(H)); self.s = s
    def strain(self, x):
        F = np.einsum('tki,tij->tkj', np.stack([x[self.T[:, 1]] - x[self.T[:, 0]], x[self.T[:, 2]] - x[self.T[:, 0]]], 2), self.D); l = np.linalg.norm(F, axis=1); return l[:, 0] - 1, l[:, 1] - 1, (F[:, :, 0]*F[:, :, 1]).sum(1)
def idx(T, t, v): return (T[t] == v[:, None]).argmax(1)
def cotan(o, a, b): u, v = a - o, b - o; return (u*v).sum(1)/np.maximum(np.abs(u[:, 0]*v[:, 1] - u[:, 1]*v[:, 0]), 1e-9)

@njit(cache=True, fastmath=True)
def sample(G, lo, h, p):
    """Distance and its slope (not of length 1) between the eight corners."""
    q0, q1, q2 = (p[0] - lo[0])/h, (p[1] - lo[1])/h, (p[2] - lo[2])/h
    q0 = min(max(q0, 0.), G.shape[0] - 1.001); q1 = min(max(q1, 0.), G.shape[1] - 1.001); q2 = min(max(q2, 0.), G.shape[2] - 1.001); i, j, k = int(q0), int(q1), int(q2); u, v, w = q0 - i, q1 - j, q2 - k
    a, b, c, d = G[i, j, k], G[i, j, k+1], G[i, j+1, k], G[i, j+1, k+1]; e, f, g, l = G[i+1, j, k], G[i+1, j, k+1], G[i+1, j+1, k], G[i+1, j+1, k+1]
    x0 = (a*(1-w) + b*w)*(1-v) + (c*(1-w) + d*w)*v; x1 = (e*(1-w) + f*w)*(1-v) + (g*(1-w) + l*w)*v
    y0 = (a*(1-w) + b*w)*(1-u) + (e*(1-w) + f*w)*u; y1 = (c*(1-w) + d*w)*(1-u) + (g*(1-w) + l*w)*u
    z0 = (a*(1-v) + c*v)*(1-u) + (e*(1-v) + g*v)*u; z1 = (b*(1-v) + d*v)*(1-u) + (f*(1-v) + l*v)*u
    return x0*(1-u) + x1*u, x1 - x0, y1 - y0, z1 - z0

@njit(cache=True, fastmath=True)
def run(x, v, w, T, D, area, k, orderT, H, Hw, Hk, orderH, A, B, layer, shift, lo, h, thick, mu, drag, dt, steps, g, pin, pinned, near, gap, warm):
    """One movement from the grids A to the grids B (list of grids; layer: which one, and how much farther off, for each point; -1: none). shift: the way of the form at each point. near: pairs of points that stay `gap` apart."""
    n = len(x); old = x.copy(); dt2 = dt*dt; ng = layer.shape[1]
    for s in range(steps):
        f = (s + 1)/steps
        for i in range(n):
            for c in range(3): old[i, c] = x[i, c]
            v[i, 1] -= g*dt
            for c in range(3): v[i, c] *= warm; x[i, c] += v[i, c]*dt
        for q in orderH:
            i0, i1, i2, i3 = H[q]; a0, a1, a2, a3 = Hw[q]
            if Hk[q] <= 0.: continue
            l0 = a0*x[i0, 0] + a1*x[i1, 0] + a2*x[i2, 0] + a3*x[i3, 0]; l1 = a0*x[i0, 1] + a1*x[i1, 1] + a2*x[i2, 1] + a3*x[i3, 1]; l2 = a0*x[i0, 2] + a1*x[i1, 2] + a2*x[i2, 2] + a3*x[i3, 2]
            W = w[i0]*a0*a0 + w[i1]*a1*a1 + w[i2]*a2*a2 + w[i3]*a3*a3; z = -1./(W + 1./(Hk[q]*dt2))
            for c, l in ((0, l0), (1, l1), (2, l2)): x[i0, c] += z*w[i0]*a0*l; x[i1, c] += z*w[i1]*a1*l; x[i2, c] += z*w[i2]*a2*l; x[i3, c] += z*w[i3]*a3*l
        for t in orderT:
            i, j, m = T[t]; d00, d01, d10, d11 = D[t, 0, 0], D[t, 0, 1], D[t, 1, 0], D[t, 1, 1]
            for kind in range(3):
                e0, e1, e2 = x[j, 0] - x[i, 0], x[j, 1] - x[i, 1], x[j, 2] - x[i, 2]; f0, f1, f2 = x[m, 0] - x[i, 0], x[m, 1] - x[i, 1], x[m, 2] - x[i, 2]
                if kind < 2:
                    p, r = (d00, d10) if kind == 0 else (d01, d11); a, b, c = e0*p + f0*r, e1*p + f1*r, e2*p + f2*r; l = (a*a + b*b + c*c)**.5 + 1e-12; C = l - 1.; a /= l; b /= l; c /= l
                    g1, g2 = p, r; gi = -(p + r); W = w[i]*gi*gi + w[j]*g1*g1 + w[m]*g2*g2; z = -C/(W + 1./(k[kind]*area[t]*dt2)); zi, zj, zm = z*w[i]*gi, z*w[j]*g1, z*w[m]*g2
                    x[i, 0] += zi*a; x[i, 1] += zi*b; x[i, 2] += zi*c; x[j, 0] += zj*a; x[j, 1] += zj*b; x[j, 2] += zj*c; x[m, 0] += zm*a; x[m, 1] += zm*b; x[m, 2] += zm*c
                else:
                    a0, a1, a2 = e0*d00 + f0*d10, e1*d00 + f1*d10, e2*d00 + f2*d10; b0, b1, b2 = e0*d01 + f0*d11, e1*d01 + f1*d11, e2*d01 + f2*d11; C = a0*b0 + a1*b1 + a2*b2
                    j0, j1, j2 = b0*d00 + a0*d01, b1*d00 + a1*d01, b2*d00 + a2*d01; m0, m1, m2 = b0*d10 + a0*d11, b1*d10 + a1*d11, b2*d10 + a2*d11; q0, q1, q2 = -j0 - m0, -j1 - m1, -j2 - m2
                    W = w[i]*(q0*q0 + q1*q1 + q2*q2) + w[j]*(j0*j0 + j1*j1 + j2*j2) + w[m]*(m0*m0 + m1*m1 + m2*m2); z = -C/(W + 1./(k[2]*area[t]*dt2))
                    x[i, 0] += z*w[i]*q0; x[i, 1] += z*w[i]*q1; x[i, 2] += z*w[i]*q2; x[j, 0] += z*w[j]*j0; x[j, 1] += z*w[j]*j1; x[j, 2] += z*w[j]*j2; x[m, 0] += z*w[m]*m0; x[m, 1] += z*w[m]*m1; x[m, 2] += z*w[m]*m2
        for q in range(len(near)):
            i, j = near[q]; a, b, c = x[i, 0] - x[j, 0], x[i, 1] - x[j, 1], x[i, 2] - x[j, 2]; l = a*a + b*b + c*c
            if l < gap*gap and l > 1e-9: l = l**.5; z = .5*(gap - l)/l; x[i, 0] += z*a; x[i, 1] += z*b; x[i, 2] += z*c; x[j, 0] -= z*a; x[j, 1] -= z*b; x[j, 2] -= z*c
        for i in range(n):
            if pinned[i, 1] > 0.:
                for c in range(3): x[i, c] += pinned[i, c]*(pin[i, c] + shift[i, c]*(f - 1.) - x[i, c])
            best = 1e9; b0 = b1 = b2 = 0.
            for q in range(ng):
                off = layer[i, q]
                if off < 0.: continue
                da, a0, a1, a2 = sample(A[q], lo, h, x[i]); db, c0, c1, c2 = sample(B[q], lo, h, x[i]); d = da + (db - da)*f - off
                if d < best: best = d; b0, b1, b2 = a0 + (c0 - a0)*f, a1 + (c1 - a1)*f, a2 + (c2 - a2)*f
            if best < thick:
                l = (b0*b0 + b1*b1 + b2*b2)**.5 + 1e-9; b0 /= l; b1 /= l; b2 /= l; z = min(thick - best, 4.); x[i, 0] += z*b0; x[i, 1] += z*b1; x[i, 2] += z*b2
                r0, r1, r2 = x[i, 0] - old[i, 0] - shift[i, 0]/steps, x[i, 1] - old[i, 1] - shift[i, 1]/steps, x[i, 2] - old[i, 2] - shift[i, 2]/steps; q = r0*b0 + r1*b1 + r2*b2; r0 -= q*b0; r1 -= q*b1; r2 -= q*b2; l = (r0*r0 + r1*r1 + r2*r2)**.5
                if l > 1e-9: q = min(1., mu[i]*z/l); x[i, 0] -= q*r0; x[i, 1] -= q*r1; x[i, 2] -= q*r2
        for i in range(n):
            for c in range(3): v[i, c] = (x[i, c] - old[i, c])/dt
            l = (v[i, 0]**2 + v[i, 1]**2 + v[i, 2]**2)**.5
            if l > drag:
                for c in range(3): v[i, c] *= drag/l

def pairs(x, T, r, far=3):
    """Pairs of points nearer than r that are not neighbours over `far` edges."""
    from scipy.spatial import cKDTree; import scipy.sparse as sp
    P = cKDTree(x).query_pairs(r, output_type='ndarray')
    if not len(P): return np.zeros((0, 2), np.int64)
    n = len(x); e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); A = sp.coo_matrix((np.ones(2*len(e), bool), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); Q = A
    for _ in range(far - 1): Q = ((Q @ A) + Q).astype(bool)
    return P[~np.asarray(Q[P[:, 0], P[:, 1]]).ravel()].astype(np.int64)
