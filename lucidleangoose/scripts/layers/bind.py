"""Bones of the picture (the matrices of docs/studies/rummage/figure.js) and the weights of a point on them."""
import numpy as np
from scipy.spatial import cKDTree
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
NB, STEPS, PARTS = 17, 7, 32; BONES = NB+4*STEPS; LPALM = BONES+2*PARTS; NM = LPALM+1
TWIST = {2: 0, 8: 1, 3: 2, 9: 3}
def mirror_bone(b):
    """The bone on the other side."""
    pairs = {2: 8, 3: 9, 10: 13, 11: 14, 12: 15, 4: LPALM}; pairs.update({v: k for k, v in pairs.items()})
    if b in pairs: return pairs[b]
    if NB <= b < BONES: n, i = divmod(b-NB, STEPS); return NB+(n ^ 1)*STEPS+i
    if BONES <= b < LPALM: s, i = divmod(b-BONES, PARTS); return BONES+(1-s)*PARTS+i
    return b
def dense(p, W, rest):
    """Weights of skin points on all picture bones from the 14 rough parts of skin.py, split as figure.js does."""
    o = np.zeros((len(p), NM)); y = p[:, 1]; low = 1-smooth(1.012, 1.172, y); up = smooth(1.43, 1.53, y)
    t = W[:, 0]; o[:, 0] = t*low; o[:, 1] = t*(1-low)*(1-up); o[:, 16] = t*up+W[:, 13]*1
    def spread(b, w, top, end):
        k = np.clip((top-y)/(top-end), 0, 1)*(STEPS-1); i = np.minimum(STEPS-2, np.floor(k).astype(int)); b0 = NB+TWIST[b]*STEPS+i; r = np.arange(len(p)); np.add.at(o, (r, b0), w*(1-k+i)); np.add.at(o, (r, b0+1), w*(k-i))
    ys, ye, yw = rest[2][1], rest[3][1], rest[4][1]
    spread(2, W[:, 1], ys, ye); spread(3, W[:, 2], ye, yw); o[:, 4] += W[:, 3]; spread(8, W[:, 4], ys, ye); spread(9, W[:, 5], ye, yw); o[:, LPALM] += W[:, 6]
    for i in range(6): o[:, 10+i] += W[:, 7+i]
    return o/o.sum(1, keepdims=True)
def top4(D):
    i = np.argsort(-D, 1)[:, :4]; w = np.take_along_axis(D, i, 1); w = w/w.sum(1, keepdims=True); q = np.floor(w*255).astype(int); r = 255-q.sum(1); q[:, 0] += r; return i.astype(np.uint8), q.astype(np.uint8)
class Near:
    """Weights inside the body: the mean of the skin near by, by distance."""
    def __init__(self, p, D, k=24): self.t = cKDTree(p); self.D = D; self.k = k
    def __call__(self, q):
        """Weights on all bones; the caller may use a tree of only some of the skin."""
        d, i = self.t.query(q, k=self.k); s = d[:, :1]+.012; w = np.exp(-((d-d[:, :1])/(.35*s))**2); w /= w.sum(1, keepdims=True); return np.einsum('ij,ijk->ik', w, self.D[i])
