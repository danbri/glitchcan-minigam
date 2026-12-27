"""The pattern pieces of the orchard outfit, flat, in mm, and how they are sewn. A piece is a closed row of named edges (counter-clockwise); a seam joins two edges, which get the same number of points.
x of a piece: from the middle of the body to her side; y: the height that the place has at rest, as near as it goes. All sizes are choices from usual pattern drafting with the girths of the stored form (record: docs/people-body/garments.md)."""
import numpy as np, triangle
from scipy.spatial import cKDTree

def curve(*p, n=40):
    """Smooth line through the points; ('c', a, b, c, d) is one Bezier curve."""
    if p[0] == 'c': a, b, c, d = map(np.array, p[1:]); t = np.linspace(0, 1, n)[:, None]; return a*(1-t)**3 + 3*b*t*(1-t)**2 + 3*c*t*t*(1-t) + d*t**3
    P = np.array(p, float)
    if len(P) == 2: return P
    from scipy.interpolate import CubicSpline
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1)**.5)]; return CubicSpline(s, P)(np.linspace(0, s[-1], n*(len(P)-1)))
def length(l): return np.linalg.norm(np.diff(l, axis=0), axis=1).sum()
def cut(l, n):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(l, axis=0), axis=1))]; t = np.linspace(0, s[-1], n+1); return np.c_[np.interp(t, s, l[:, 0]), np.interp(t, s, l[:, 1])]
def flip(l): return np.array(l)[::-1]

class Piece:
    def __init__(self, name, edges, side=1): self.name, self.edges, self.side = name, [(k, np.array(v, float)) for k, v in edges], side
    def build(self, counts, a):
        P = []; self.at = {}
        for k, l in self.edges: q = cut(l, counts[k]); self.at[k] = (len(P), len(q)); P += list(q[:-1])
        P = np.array(P); m = len(P); self.at = {k: [(o + i) % m for i in range(n)] for k, (o, n) in self.at.items()}
        lo, hi = P.min(0), P.max(0); ys = np.arange(lo[1], hi[1], a*3**.5/2); G = np.concatenate([np.c_[np.arange(lo[0] + (i % 2)*a/2, hi[0], a), np.full(len(np.arange(lo[0] + (i % 2)*a/2, hi[0], a)), y)] for i, y in enumerate(ys)])
        from matplotlib.path import Path
        G = G[Path(P).contains_points(G)]; G = G[cKDTree(np.concatenate([cut(np.r_[P, P[:1]], 8*m)])).query(G)[0] > .62*a]
        s = np.c_[np.arange(m), (np.arange(m) + 1) % m]; t = triangle.triangulate(dict(vertices=np.r_[P, G], segments=s), 'pQ'); self.X, self.T = t['vertices'], t['triangles']; assert len(self.X) == m + len(G)
        A = self.X[self.T]; u, v = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]; w = u[:, 0]*v[:, 1] - u[:, 1]*v[:, 0]; self.T = np.where((w > 0)[:, None], self.T, self.T[:, ::-1]); self.T = self.T[np.abs(w) > .02*a*a]; return self

def sew(pieces, seams, a, counts={}):
    """-> dict: X flat place of each corner of each triangle, T points of the garment, piece of each triangle, own: for each piece the points of the garment."""
    n = {}; edge = {(p.name, k): l for p in pieces for k, l in p.edges}; group = {k: k for k in edge}
    def find(k):
        while group[k] != k: k = group[k]
        return k
    folds = {(s[0], t[0]) for s, t in seams if len(t) > 2}; seams = [(s, t[:2], len(t) > 2) for s, t in seams]
    for s, t, _ in seams: group[find(s)] = find(t)
    for k in edge: n.setdefault(find(k), []).append(length(edge[k]))
    size = {g: max(1, round(counts.get(g, np.mean(v)/a))) for g, v in n.items()}
    for p in pieces: p.build({k: size[find((p.name, k))] for k, _ in p.edges}, a)
    base = {}; o = 0
    for p in pieces: base[p.name] = o; o += len(p.X)
    up = np.arange(o); by = {p.name: p for p in pieces}
    def root(i):
        while up[i] != i: i = up[i]
        return i
    for (p, e), (q, f), fold in seams:
        A, B = by[p].at[e], by[q].at[f][::1 if fold else -1]   # both pieces go round the same way, so the edges meet head to tail; at a fold the second layer lies back on the first
        for i, j in zip(A, B): x, y = root(base[p] + i), root(base[q] + j); up[max(x, y)] = min(x, y)
    r = np.array([root(i) for i in range(o)]); ids, new = np.unique(r, return_inverse=True)
    return dict(n=len(ids), T=np.concatenate([new[p.T + base[p.name]] for p in pieces]), flat=np.concatenate([p.X[p.T] for p in pieces]), piece=np.concatenate([np.full(len(p.T), i) for i, p in enumerate(pieces)]), own={p.name: new[base[p.name]:base[p.name] + len(p.X)] for p in pieces}, pieces=by, names=[p.name for p in pieces], folds=folds)

def mirrored(name, edges, turn=1):
    """The piece for her right side and for her left side, each as a person sees it from outside. turn -1: on her right side x goes to the left there (front pieces)."""
    return [Piece(name + s, ccw([(k, np.array(l, float)*[k_, 1]) for k, l in edges]), k_) for s, k_ in (('R', turn), ('L', -turn))]

# ---------- the shirt
CHEST, WAIST, HEM = 262, 242, 272   # half of a half: 4 x 262 = 1048 mm at the chest (the body has 950), 968 at the waist (780), 1038 where the side seam ends (with FLAT): the jeans have 1100 there, so the edge lies close to the hips. With a wider or an open edge the arms press the sides in, and the front stands off
SLIT = 884   # there the side seam ends
SLEEVE = (196., 162., 152.)   # half width of the sleeve at the armhole, the elbow and the end: 380, 322, 304 mm round (the arm has 300, 240, 215)
SOFT = 22   # the front is so much wider than its shoulder seam, each half: one soft pleat in the middle of the seam, which falls as a fold over the chest
FLAT = 9, 25, 25   # each half of the front is narrower than the back by this, at the waist (1134), the belly (985) and the hem: the hem falls back to the jeans below the chest. With 0 it stood 46 mm off
TIP, BACK = 189, 188   # the shoulder seam ends on the end of her shoulder; half width of the back
LEAF = 1.3   # how much the seam of the collar leaf bends, each half, rad: its outer edge is longer than the seam by this times its depth
UNDER, YOKE, OPEN, ROLL = 1216, 1368, 1348, 55   # heights: armhole, yoke seam, lowest open place of the front; width of one turn of the sleeve
def shoulder(tip, neck, more):
    """The shoulder seam in three parts, from the end of the shoulder to the neck: the middle one holds the pleat."""
    p, q = np.array(tip, float), np.array(neck, float); l = np.linalg.norm(q - p); a = .42*(l - more); at = lambda s: p + (q - p)*s/l; return [('shoulder1', [p, at(a)]), ('shoulder2', [at(a), at(a + more + 12)]), ('shoulder3', [at(a + more + 12), q])]
def shirt(a=10.):
    neck, tip = (76, 1466), (TIP + SOFT, 1428)
    fneck = curve('c', neck, (74, 1425), (40, 1392), (0, 1388)); farm = curve('c', tip, (TIP - 18 + SOFT, 1355), (TIP - 18 + SOFT, 1240), (CHEST - 4 + SOFT, UNDER + 9)); side = curve((CHEST - 4 + SOFT, UNDER + 9), (WAIST - 2 + SOFT - FLAT[0], 1134), (WAIST + 15 + .7*SOFT - FLAT[1], 985), (HEM - FLAT[2], SLIT)); fhem = curve('c', (HEM - FLAT[2], SLIT), (225 - .7*FLAT[2], 838), (170, 806), (0, 802))
    front = [('middle', [(0, OPEN), (0, 802)][::1]), ('hem', flip(fhem)), ('side', flip(side)), ('arm', flip(farm)), *shoulder(tip, neck, SOFT), ('neck', fneck), ('open', [(0, 1388), (0, OPEN)])]
    byoke = BACK; barm = curve('c', (byoke + 8, YOKE), (BACK - 6, 1310), (BACK, 1240), (CHEST + 4, UNDER)); bhem = curve('c', (HEM + 4, SLIT), (230, 822), (175, 776), (0, 770)); full = 20   # full: cloth gathered into the yoke, each half
    back = [('middle', [(-full, YOKE), (-full, 770)]), ('hem', [(-full, 770)] + list(flip(bhem))), ('side', curve((HEM + 4, SLIT), (WAIST + 19, 985), (WAIST + 2, 1130), (CHEST + 4, UNDER))), ('arm', flip(barm)), ('yoke', [(byoke + 8, YOKE), (-full, YOKE)])]
    yoke = [('middle', [(0, 1452), (0, YOKE)]), ('low', [(0, YOKE), (byoke, YOKE)]), ('arm', [(byoke, YOKE), (TIP + 1, 1444)]), *shoulder((TIP + 1, 1444), (77, 1478), 0), ('neck', curve('c', (77, 1478), (60, 1458), (30, 1452), (0, 1452)))]
    # The sleeve, flat: the middle on the outer side of the arm, its underarm seam inside. y: height on the arm at rest.
    lf, ly, lb = length(farm), 76., length(barm); (wide, elbow, end), cap, low, top = SLEEVE, 130., 984., 1396.   # half width, height of the cap, end of the sleeve, its top
    pit = top - cap; c = curve('c', (-wide, pit), (-.58*wide, pit + 14), (-.45*wide, top), (0, top)); d = curve('c', (0, top), (.45*wide, top), (.58*wide, pit + 14), (wide, pit)); line = np.r_[c, d[1:]]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; t = np.array([lb, ly, lf]); t = s[-1]*np.cumsum(t)/t.sum(); at = lambda u: np.c_[np.interp(u, s, line[:, 0]), np.interp(u, s, line[:, 1])]
    parts = [at(np.linspace(p, q, 60)) for p, q in ((0, t[0]), (t[0], t[1]), (t[1], t[2]))]   # back, yoke, front
    # right arm seen from outside: the front of the body is on the right-hand side of the piece
    sleeve = [('under1', [(-wide, pit), (-elbow, 1080), (-end, low)]), ('end', [(-end, low), (end, low)]), ('under2', [(end, low), (elbow, 1080), (wide, pit)]), ('capF', flip(parts[2])), ('capY', flip(parts[1])), ('capB', flip(parts[0]))]
    a0, a1 = end + 4, end + 13; turn = [('low', [(-a0, 0), (a0, 0)]), ('side1', [(a0, 0), (a1, ROLL)]), ('top', [(a1, ROLL), (-a1, ROLL)]), ('side2', [(-a1, ROLL), (-a0, 0)])]   # the sleeve turned up two times: the outer layer, seen from outside; its upper edge is wider
    # The collar: a stand on the seam of the neck, x from the front to the middle of the back, and a leaf that turns down over it. The outer edge of the leaf is longer than its seam, so that it lies on the shoulders.
    lf, ly = length(fneck), length(yoke[-1][1]); L = lf + ly; low = curve((0, 9), (lf*.5, 3), (lf, 0), (L, 0)); high = curve((13, 35), (lf*.6, 31), (lf, 28), (L, 27)); q = low[:, 0].searchsorted(lf)
    stand = [('low1', np.r_[low[:q], [[lf, 0]]]), ('low2', np.r_[[[lf, 0]], low[q:]]), ('back', [(L, 0), (L, 27)]), ('fold', flip(high)), ('tab', curve('c', (13, 35), (6, 35), (2, 32), (1, 27))), ('front', [(1, 27), (0, 9)])]
    m = length(high); u = np.linspace(0, m, 60); h = LEAF*u/m; c = np.c_[np.cumsum(np.cos(h)), np.cumsum(np.sin(h))]*m/60; c -= c[0]; out = np.c_[np.sin(h), -np.cos(h)]*(41 + 27*np.clip((u - .45*m)/(.55*m), 0, 1)**1.5)[:, None]; edge = c + out; edge[-14:, 0] += np.linspace(0, 1, 14)**2*9   # u from the middle of the back to the front
    leaf = [('fold', c*[-1, 1]), ('front', [c[-1]*[-1, 1], edge[-1]*[-1, 1]]), ('edge', flip(edge)*[-1, 1]), ('back', [edge[0]*[-1, 1], c[0]*[-1, 1]])]
    P = []
    for n, e in (('front', front), ('back', back), ('yoke', yoke), ('sleeve', sleeve), ('turn', turn), ('stand', stand), ('leaf', leaf)): P += mirrored(n, e, -1 if n in ('front', 'stand', 'leaf') else 1)
    S = [((k + 'R', 'back'), (k + 'L', 'back')) for k in ('stand', 'leaf')] + [(('frontR', 'middle'), ('frontL', 'middle')), (('backR', 'middle'), ('backL', 'middle')), (('yokeR', 'middle'), ('yokeL', 'middle'))]
    for s in 'RL': S += [(('stand' + s, 'low1'), ('front' + s, 'neck')), (('stand' + s, 'low2'), ('yoke' + s, 'neck')), (('leaf' + s, 'fold'), ('stand' + s, 'fold', 'fold')), (('front' + s, 'side'), ('back' + s, 'side')), *[(('front' + s, 'shoulder%d' % i), ('yoke' + s, 'shoulder%d' % i)) for i in (1, 2, 3)], (('back' + s, 'yoke'), ('yoke' + s, 'low')), (('sleeve' + s, 'capF'), ('front' + s, 'arm')), (('sleeve' + s, 'capY'), ('yoke' + s, 'arm')), (('sleeve' + s, 'capB'), ('back' + s, 'arm')), (('sleeve' + s, 'under1'), ('sleeve' + s, 'under2')), (('turn' + s, 'side1'), ('turn' + s, 'side2')), (('turn' + s, 'low'), ('sleeve' + s, 'end', 'fold'))]
    return P, S, a
def ccw(edges):
    """The same edges, round the other way when they go clockwise."""
    P = np.concatenate([np.array(l)[:-1] for _, l in edges]); w = (P[:, 0]*np.roll(P[:, 1], -1) - P[:, 1]*np.roll(P[:, 0], -1)).sum()
    return edges if w > 0 else [(k, flip(l)) for k, l in edges[::-1]]

# ---------- the jeans
FORK, BAND, TOP, FOOT = 750., 1008., 1048., 74.   # heights: fork, lower and upper edge of the waistband, end of the leg
def jeans(a=15.):
    f = 58.; b = 112.; ff, bb = 257., 287.   # how far the fork goes to the inner side; half widths at the seat: 2 x (257 + 287 + 12) = 1112 mm (the body has 1060)
    fside = [(243, BAND), (253, 940), (ff, 880), (246, 762), (216, 500), (206, FOOT)]; bside = [(268, BAND), (281, 940), (bb, 880), (268, 762), (211, 500), (201, FOOT)]
    front = [('middle', curve((0, BAND), (0, 940), (-1, 850)).tolist() + curve('c', (-1, 850), (-2, 782), (-8, FORK + 3), (-f, FORK))[1:].tolist()), ('inner', curve((-f, FORK), (-14, 640), (2, 500), (12, FOOT))), ('foot', [(12, FOOT), (206, FOOT)]), ('side', flip(curve(*fside))), ('waist', [(243, BAND), (0, BAND)])]
    back = [('middle', curve((16, BAND + 24), (-6, 930), (-14, 860)).tolist() + curve('c', (-14, 860), (-20, 780), (-34, FORK - 3), (-b, FORK - 8))[1:].tolist()), ('inner', curve((-b, FORK - 8), (-46, 640), (-17, 500), (-7, FOOT))), ('foot', [(-7, FOOT), (201, FOOT)]), ('side', flip(curve(*bside))), ('waist', curve((268, BAND), (140, BAND + 8), (16, BAND + 24)))]
    w1, w2 = 244., 248.
    band = [('low1', [(0, 0), (w1, 0)]), ('low2', [(w1, 0), (w1 + w2, 0)]), ('back', [(w1 + w2, 0), (w1 + w2 - 9, 40)]), ('top', [(w1 + w2 - 9, 40), (0, 40)]), ('front', [(0, 40), (0, 0)])]
    P = []
    for n, e in (('front', front), ('back', back), ('band', band)): P += mirrored(n, e, 1 if n == 'back' else -1)
    S = [(('frontR', 'middle'), ('frontL', 'middle')), (('backR', 'middle'), ('backL', 'middle')), (('bandR', 'front'), ('bandL', 'front')), (('bandR', 'back'), ('bandL', 'back'))]
    for s in 'RL': S += [(('front' + s, 'side'), ('back' + s, 'side')), (('front' + s, 'inner'), ('back' + s, 'inner')), (('front' + s, 'waist'), ('band' + s, 'low1')), (('back' + s, 'waist'), ('band' + s, 'low2'))]
    return P, S, a

if __name__ == '__main__':
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, sys
    fig, ax = plt.subplots(1, 2, figsize=(16, 9))
    for A, make in zip(ax, (shirt, jeans)):
        P, S, a = make(); G = sew(P, S, a); x = 0; print(make.__name__, G['n'], 'points', len(G['T']), 'triangles')
        for (p, e), (q, f, *_) in S: l = [length(dict(G['pieces'][k].edges)[j]) for k, j in ((p, e), (q, f))]; print('  %-9s %-8s %6.0f  %-9s %-8s %6.0f  %+.1f %%' % (p, e, l[0], q, f, l[1], 100*(l[0]/l[1] - 1))) if p[-1] == 'R' else 0
        for p in P:
            if p.name[-1] == 'R': A.triplot(p.X[:, 0] + x - p.X[:, 0].min(), p.X[:, 1], p.T, lw=.3); x += np.ptp(p.X[:, 0]) + 30
        A.set_aspect('equal')
    plt.savefig(sys.argv[1], dpi=80)
