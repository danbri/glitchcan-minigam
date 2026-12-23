"""Bones, tendons and muscles of BodyParts3D 3.0 fitted into Ana. First landmarks at the joints (thin plate warp), then a smooth field that brings
the outside of muscle and bone to the inner side of the fat. Record: docs/people-body/body-layers.md."""
import numpy as np
from pathlib import Path
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, binary_closing, binary_fill_holes, binary_dilation, binary_erosion, label
from scipy.spatial import cKDTree
import fast_simplification, trimesh
import parts
unit = lambda v: v/np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))

class Atlas:
    def __init__(self, root):
        d = Path(root)/'assets/BodyParts3D_data'; self.d = d
        self.id = {l.rstrip('\n').split('\t')[1]: l.split('\t')[0] for l in open(d/'parts_list_e.txt') if '\t' in l}
    def read(self, name, faces=None):
        b = (self.d/'stl'/(self.id[name]+'.stl')).read_bytes(); k = np.frombuffer(b, '<u4', 1, 80)[0]
        v = np.frombuffer(b, np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]), k, 84)['v'].reshape(-1, 3).astype(float)
        u, i = np.unique(np.round(v, 3), axis=0, return_inverse=True); t = i.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
        p = u[:, [1, 2, 0]]*[-.001, .001, -.001]  # x forward, y up, z to her right, m
        # a proper turn has determinant +1: (x,y,z) -> (-y, z, -x)
        if faces and len(t) > faces: p, t = fast_simplification.simplify(p.astype(np.float32), t.astype(np.int64), target_count=int(faces), agg=5); p = p.astype(float)
        return p, t
    def pair(self, name, faces=None): return self.read(name.replace('@', 'right'), faces)

def sphere(p):
    A = np.c_[2*p, np.ones(len(p))]; s = np.linalg.lstsq(A, (p*p).sum(1), rcond=None)[0]; return s[:3], np.sqrt(s[3]+s[:3]@s[:3])
def cross(c, ax, r):
    """A joint and four points round it, so that the warp also carries direction and girth."""
    ax = unit(ax); u = unit(np.cross(ax, [0, 0, 1.])); w = np.cross(ax, u); return [c, c+r*u, c-r*u, c+r*w, c-r*w]

def landmarks(A, rest, frames, foot, k_hand):
    """Pairs of points (atlas, Ana) for the right side; the caller mirrors them."""
    s, t = [], []; g = {n: A.pair(n)[0] for n in ('@ femur', '@ tibia', '@ talus', '@ humerus', '@ ulna', '@ radius', '@ lunate', '@ scaphoid', '@ capitate', '@ calcaneus')}
    fem = g['@ femur']; top = fem[(fem[:, 1] > fem[:, 1].max()-.075) & (fem[:, 2] < np.sort(fem[:, 2])[int(.03*len(fem))]+.028)]; H, r = sphere(top)
    for _ in range(4): q = top[abs(np.linalg.norm(top-H, axis=1)-r) < .003]; H, r = sphere(q)
    low = fem[fem[:, 1] < fem[:, 1].min()+.032]; K = (low.min(0)+low.max(0))/2; K[1] = fem[:, 1].min()+.022
    tal = g['@ talus']; N = tal[tal[:, 1] > tal[:, 1].max()-.012].mean(0); N[1] = tal[:, 1].max()-.010
    hum = g['@ humerus']; top = hum[hum[:, 1] > hum[:, 1].max()-.035]; m = top[top[:, 2] < np.median(top[:, 2])]; S, rs = sphere(m)
    low = hum[hum[:, 1] < hum[:, 1].min()+.018]; E = low.mean(0); E[1] = hum[:, 1].min()+.012
    W = (g['@ lunate'].mean(0)+g['@ scaphoid'].mean(0))/2; W[1] = np.sort(g['@ radius'][:, 1])[int(.01*len(g['@ radius']))]
    print('atlas joints', *(np.round(x, 3) for x in (H, K, N, S, E, W)), 'head radius', round(r, 4), round(rs, 4))
    R = lambda b: np.array(rest[b], float); j = {'H': (H, R(10)), 'K': (K, R(11)), 'N': (N, R(12)), 'S': (S, R(2)), 'E': (E, R(3)), 'W': (W, R(4))}
    ks = {}
    for a, b, ra in (('H', 'K', .05), ('K', 'N', .035), ('S', 'E', .035), ('E', 'W', .028)):
        (p, P), (q, Q) = j[a], j[b]; f = np.linalg.norm(Q-P)/np.linalg.norm(q-p); ks[a+b] = f; girth = f if a in 'HK' else f; girth = .5*girth+.5
        for x in (0., .5, 1.) if a in 'HS' else (.5, 1.):
            for u, v in zip(cross(p+(q-p)*x, q-p, ra), cross(P+(Q-P)*x, Q-P, ra*girth)): s.append(u); t.append(v)
    print('length factors', {k: round(v, 3) for k, v in ks.items()})
    # Hand: each phalanx goes on its bone of the straight hand.
    palm = R(4)
    for i, f in enumerate(parts.FINGER+['thumb']):
        for jn, kind in enumerate(('proximal', 'middle', 'distal') if f != 'thumb' else ('metacarpal', 'proximal', 'distal')):
            p = A.pair(f'{kind} phalanx of @ {f}' if kind != 'metacarpal' else '@ first metacarpal bone')[0]; fr = frames[3*i+jn]; c = p.mean(0); ax = np.linalg.svd(p-c, full_matrices=False)[2][0]; ax *= np.sign(ax@(c-W)) or 1
            h = (p-c)@ax; lo, hi = c+ax*np.quantile(h, .02), c+ax*np.quantile(h, .98); M = np.array(fr['r']).reshape(3, 3); at = palm+np.array(fr['at'])*k_hand; end = at-M[:, 1]*fr['long']*k_hand
            s += [lo+.001*ax, (lo+hi)/2]+([hi] if jn == 2 else []); t += [at-M[:, 1]*.001, (at+end)/2]+([at-M[:, 1]*fr['long']*k_hand*.93] if jn == 2 else [])
    # Foot: heel, ball, tips of the toes, from the skin of the foot.
    cal = g['@ calcaneus']; s.append(cal[cal[:, 0].argmin()]); t.append(foot['heel']); s.append(cal[cal[:, 1].argmin()]); t.append(foot['heel_low'])
    for n, toe in enumerate(parts.TOES):
        d = A.pair(f'distal phalanx of @ {toe}')[0]; s.append(d[d[:, 0].argmax()]); t.append(foot['tips'][n]); b = A.pair(f'@ {parts.ORD[n]} metatarsal bone')[0]; s.append(b[b[:, 0] > b[:, 0].max()-.012].mean(0)); t.append(foot['balls'][n])
    return np.array(s), np.array(t)

class Warp:
    def __init__(self, s, t, lam=1e-6): self.f = RBFInterpolator(s, t-s, kernel='thin_plate_spline', smoothing=lam)
    def __call__(self, p): return p+self.f(p)

class Field:
    """A displacement on a grid."""
    def __init__(self, lo, hi, h): self.lo = np.array(lo); self.h = h; self.n = np.ceil((np.array(hi)-lo)/h).astype(int)+1; self.u = np.zeros((3, *self.n))
    def at(self, p, u=None): u = self.u if u is None else u; q = ((p-self.lo)/self.h).T; return np.stack([map_coordinates(c, q, order=1, mode='nearest') for c in u], 1)
    def splat(self, p, d, w, sigma):
        """Smooth field that takes the values d at p with weight w."""
        q = (p-self.lo)/self.h; i = np.floor(q).astype(int); f = q-i; num = np.zeros((4, *self.n))
        for c in range(8):
            o = np.array([c >> 2 & 1, c >> 1 & 1, c & 1]); j = np.clip(i+o, 0, self.n-1); k = w*np.prod(np.where(o, f, 1-f), 1); ix = tuple(j.T); np.add.at(num[3], ix, k)
            for a in range(3): np.add.at(num[a], ix, k*d[:, a])
        g = [gaussian_filter(x, sigma/self.h, truncate=3) for x in num]; g[3] = g[3]+1e-6*g[3].max()+1e-12; return np.stack([x/g[3] for x in g[:3]])

def solid(p, tri, lo, h, n):
    """Signed distance (m, negative inside) of a closed surface on a grid."""
    m = trimesh.Trimesh(p, tri, process=False); c = m.triangles; area = m.area_faces; pts = [p]
    k = np.maximum(1, np.ceil(area/(h*h*.12)).astype(int)); rep = np.repeat(np.arange(len(c)), k); rng = np.random.default_rng(1); r = rng.random((len(rep), 2)); f = r.sum(1) > 1; r[f] = 1-r[f]; a = c[rep]; pts.append(a[:, 0]+r[:, :1]*(a[:, 1]-a[:, 0])+r[:, 1:]*(a[:, 2]-a[:, 0]))
    q = np.concatenate(pts); i = np.rint((q-lo)/h).astype(int); ok = ((i >= 0) & (i < n)).all(1); g = np.zeros(n, bool); g[tuple(i[ok].T)] = 1; return g
def signed(shell, h, close=0):
    g = binary_closing(np.pad(shell, close+2), iterations=close) if close else np.pad(shell, 2); out = label(~g)[0]; inside = ~(out == out[0, 0, 0])
    for y in range(inside.shape[1]): inside[:, y] = binary_fill_holes(inside[:, y])
    s = distance_transform_edt(~inside)-distance_transform_edt(inside); s = np.where(s > 0, s-.5, s+.5)*h; c = close+2; return s[c:-c, c:-c, c:-c]

# Thickness of skin and fat together (mm) at places of the right side of the body (x, y, z in m, rest pose), for a woman of about 23 kg/m2. Sources and
# choices: docs/people-body/body-layers.md. Between the places the value goes over smoothly.
FAT = [(.12, 1.02, .05, 20), (.11, 1.0, .12, 20), (.0, 1.03, .165, 19), (.12, 1.16, .05, 13), (.02, 1.18, .135, 11), (.11, .95, .03, 22), (.10, 1.33, .0, 6), (.085, 1.38, .08, 8), (.03, 1.43, .1, 7), (.11, 1.26, .1, 12), (.02, 1.27, .15, 10),
       (-.10, 1.28, .09, 9), (-.10, 1.36, .05, 8), (-.08, 1.3, .0, 6), (-.08, 1.12, .0, 7), (-.10, 1.06, .07, 15), (-.13, .97, .0, 11), (-.135, .92, .08, 27), (-.09, .86, .12, 24), (-.02, .9, .185, 23), (.02, .8, .18, 18), (.1, .85, .1, 15),
       (.1, .72, .09, 13), (.08, .6, .09, 10), (.0, .7, .01, 17), (.0, .82, .02, 17), (.0, .6, .02, 12), (-.08, .72, .1, 14), (-.07, .58, .09, 11), (.0, .68, .165, 15), (.0, .57, .145, 9), (.06, .52, .085, 5), (-.06, .5, .085, 9), (0, .51, .14, 5), (0, .51, .03, 7),
       (-.09, .38, .1, 8), (-.05, .38, .04, 9), (-.04, .37, .155, 7), (.03, .36, .1, 5), (.03, .36, .07, 3.6), (.02, .2, .085, 3.4), (-.05, .2, .09, 5), (.0, .1, .06, 3), (.0, .1, .11, 3), (.08, .06, .08, 3), (.15, .03, .08, 3.5), (.05, .0, .08, 7), (-.035, .0, .08, 12), (-.05, .05, .08, 5),
       (-.0, 1.38, .245, 8), (.03, 1.3, .22, 7), (-.065, 1.28, .2, 14), (-.065, 1.2, .21, 13), (.03, 1.2, .2, 6), (-.01, 1.2, .25, 8), (-.01, 1.22, .16, 9), (-.06, 1.1, .22, 4), (.02, 1.08, .21, 6), (0, 1.0, .26, 5), (0, 1.0, .19, 5), (-.05, .98, .22, 4), (0, .88, .23, 3), (0, .8, .2, 2.4),
       (-.06, 1.46, .02, 7), (.0, 1.47, .055, 5), (.05, 1.45, .02, 4.5), (.05, 1.55, .0, 4), (.0, 1.7, .0, 4)]
def fat(p):
    """Skin and fat (m) at points of the surface."""
    q = np.array(FAT); a = np.abs(p*[0, 0, 1])+p*[1, 1, 0]; d = ((a[:, None]-q[None, :, :3])**2).sum(2); w = 1/(d+.022**2)**2.5; return (w@q[:, 3])/w.sum(1)*1e-3
