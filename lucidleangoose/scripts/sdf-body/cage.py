"""Stored distance and cage of the body in the plain suit, from the distance functions in the rest pose: python3 cage.py <shapes.json> <out folder> <edge> <poses>. Used by cage.mjs.
The suit is a garment: the body, smoothed as cloth that spans hollows. <out folder>/head and /clothes hold the head and the dressed mesh (the two target.mjs): the hem lies on that neck, and each corner knows how far it must go in under a garment. Only these numbers are kept, no mesh.
With a last argument that starts with {: { kind: 'skin' }, her skin, the body form with toes, complete below every garment; or { kind: 'underwear', ... } (UNDERWEAR in suit-body.js), a top and shorts over it."""
import json, os, sys, numpy as np, pymeshlab as ml
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
from look import Body
WEAR = json.loads(sys.argv.pop()) if sys.argv[-1].startswith('{') else None
def load(f, toes=True):
    D = json.load(open(f))
    for l in D['limbs']: l['parts'] = [{**p, 'k': 18} if p.get('bake') and not WEAR else p for p in l['parts'] if own(p) and (toes or not p.get('bake'))] # the suit goes over the toes; the shader has no toes (footParts in foot-form.js)
    return D
own = lambda p: not any(b.startswith(('palm', 'index', 'middle', 'ring', 'little', 'thumb')) for b in p['bones'])
D = load(sys.argv[1]); out = sys.argv[2]; H, BAND, EDGE = 4., 16., float(sys.argv[3])
B = Body(D, None, 0); T = Body({**D, 'limbs': []}, None, 0); Ls = [Body({**D, 'trunk': [], 'limbs': [l]}, None, 0) for l in D['limbs']]
f = lambda p: B(p)[0]
def flat(p, d): # a floor under it: heel, ball and edge are flat, as in a person who stands (onFloor in foot-form.js)
    c = .6 - p[:, 1]; h = np.maximum(5 - np.abs(d - c), 0) / 5; return np.where(p[:, 1] < 12, np.maximum(d, c) + h * h * 5 / 4, d)
f0, f = f, lambda p: flat(np.asarray(p, float).reshape(-1, 3), f0(p))
def way(p, e=1.): g = np.stack([f(p + e * a) - f(p - e * a) for a in np.eye(3)], 1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
lo = np.floor((np.array([-150., -8, -300]) - BAND) / (8 * H)) * 8 * H; size = np.ceil((np.array([225., 1545, 300]) + BAND - lo) / (8 * H)).astype(int); n = size * 8 + 1
g = np.stack(np.meshgrid(*[lo[i] + H * np.arange(n[i]) for i in range(3)], indexing='ij'), -1); F = np.concatenate([f(s.reshape(-1, 3)) for s in np.array_split(g, 12)]).reshape(n)
# Cloth: where the mean of the neighbours is nearer than the surface there is a hollow, and the cloth goes over it. Many small steps span a hollow of about 15 mm radius; round forms stay. Not at the armpits and between the legs: a web would grow there.
step = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); Y, Zs = lo[1] + H * np.arange(n[1]), np.abs(lo[2] + H * np.arange(n[2]))
span = ((step(890, 930, Y) * (1 - step(1425, 1450, Y)))[:, None] * (1 - step(95, 130, Zs))[None])[None]; skin0, F = F, np.clip(F, -60, 60)
for _ in range(18): F += span * (np.minimum(F, gaussian_filter(F, 14 / H)) - F)
def cover(p):
    """Distance into the underwear from its hem, mm, in the rest pose; less than 0 outside. The same rule as covered() in suit-body.js."""
    U = WEAR; x, y, a = p[..., 0], p[..., 1], np.abs(p[..., 2]); A, E = np.array(U['shoulder']), np.array(U['elbow']); q = np.stack([x, y, a], -1) - A; d = E - A; k = np.clip(q @ d / (d @ d), 0, 1); arm = np.linalg.norm(q - k[..., None] * d, axis=-1) - U['arm']
    deep = U['back'] + (U['front'] - U['back']) * step(-20, 20, x); neck = np.where(y < U['neck'], (np.hypot(a / U['wide'], (y - U['neck']) / deep) - 1) * 60, a - U['wide'])
    side = U['side'][0] + (U['side'][1] - U['side'][0]) * step(U['side'][2], U['side'][3], y) - a
    return np.maximum(np.minimum.reduce([y - U['top'], arm, neck, side]), np.minimum.reduce([U['waist'] - y, y - U['leg'], arm]))
if WEAR: BODY_ = np.clip(skin0, -60, 60); F = BODY_.copy()
if WEAR and WEAR['kind'] == 'underwear':
    F = np.clip(skin0, -60, 60)
    for _ in range(18): F += span * (np.minimum(F, gaussian_filter(F, 14 / H)) - F)
    body_ = np.clip(skin0, -60, 60); arms_ = [L for L, l in zip(Ls, D['limbs']) if l['n'] == 'arm']; legs_ = [L for L, l in zip(Ls, D['limbs']) if l['n'] == 'leg']; assert arms_ and legs_
    # The cloth of the top follows the trunk alone: a span to the arm would grow a web at the arm hole.
    at = np.nonzero((np.abs(body_) < 60) & (g[..., 1] > 1150) & (g[..., 1] < 1500) & (np.abs(g[..., 2]) > 90)); F[at] = np.maximum(F[at], np.clip(T(g[at])[0], -60, 60)); C_ = gaussian_filter(F, 10 / H)
    near = lambda Q, q: np.min([L(q)[0] for L in Q], 0)
    at = np.nonzero((np.abs(body_) < 40) & (cover(g) > -4)); q = g[at]; r_ = cover(q); r_ = np.where((q[:, 1] < 1100) & (near(arms_, q) < np.minimum(T(q)[0], near(legs_, q)) - 1), -9., r_)
    F = body_.copy(); w_ = step(-4, 26, r_); F[at] = body_[at] * (1 - w_) + C_[at] * w_ - WEAR['thick'] * step(-2.5, 1.5, r_)
if WEAR and WEAR['kind'] == 'skin':
    cq = [np.fromfile(out + '/clothes/' + k, t_).reshape(-1, c_) for k, t_, c_ in (('pos.f32', '<f4', 3), ('nor.f32', '<f4', 3), ('part.u8', 'u1', 1))]; k = (cq[2][:, 0] == 1) & (np.abs(cq[0][:, 2]) > .17) & (cq[0][:, 1] > .85) & (cq[0][:, 1] < 1.03); fp, fn_ = cq[0] * 1000., cq[1]; t_ = np.fromfile(out + '/clothes/tri.u32', '<u4').reshape(-1, 3); t_ = t_[k[t_].all(1)]; m_ = np.array([(a, b, 8 - a - b) for a in range(9) for b in range(9 - a)]) / 8.; fp, fn_ = [np.einsum('mk,tkc->tmc', m_, v[t_]).reshape(-1, 3) for v in (fp, fn_)]; fn_ /= np.linalg.norm(fn_, axis=1, keepdims=True); print('points of the forearm', len(fp))
    at = np.nonzero((np.abs(F) < 30) & (np.abs(g[..., 2]) > 165) & (g[..., 1] < 965) & (g[..., 1] > 865)); q = g[at]; d, i = cKDTree(fp).query(q, k=6); w = 1 / (d + 1) ** 2; own_ = (((q[:, None] - fp[i]) * fn_[i]).sum(-1) * w).sum(1) / w.sum(1); u = (1 - step(905, 955, q[:, 1])) * (1 - step(8, 24, d[:, 0])); F[at] = F[at] * (1 - u) + own_ * u
# The hem: from 45 mm below its line the suit goes over to the skin of the head and its neck, 1.2 mm outside, and the last 6 mm are a small roll.
import sys as _s; _s.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../sdf-head'); from common import Target, normals
from look import ORIGIN
EYES = np.array([90.1, 1651.5, -12.5]) # middle of the eyes of the head that the app draws, in the body at rest
h = Target(out + '/head'); hp = h.pose('rest') + ORIGIN; ht = h.tri[(h.part[h.tri] == 0).all(1)]; hn = normals(hp, ht); k = np.unique(ht); k = k[(hp[k, 1] < 1560)]; hp, hn = hp[k], hn[k]
hem = 1462 - .32 * g[..., 0] - g[..., 1]; at = np.nonzero((hem < 48) & (hem > -40) & (np.abs(F) < 30) & (np.abs(g[..., 2]) < 110)); q = g[at]; d, i = cKDTree(hp).query(q, k=6); w = 1 / (d + 1) ** 2; skin1 = ((((q[:, None] - hp[i]) * hn[i]).sum(-1) * w).sum(1) / w.sum(1)); u = step(-45, -10, -hem[at]) * (1 - step(6, 22, d[:, 0]))
if not WEAR: F[at] = F[at] * (1 - u) + (skin1 - 1.2) * u
else:
    # Her skin: the neck of the head and the shoulder slope of the body together, so that no groove comes between them. The slope runs out from the join line on (joinLine in body-joins.js: 0 mm in front, 30 mm at the back), and there the surface is that of the head.
    at = np.nonzero((hem < 60) & (hem > -75) & (np.abs(F) < 60) & (np.abs(g[..., 2]) < 150)); q = g[at]; d, i = cKDTree(hp).query(q, k=6); w = 1 / (d + 1) ** 2; hh = -hem[at]
    # The neck is that of the one head, public/characters/ana-head.json, so head and body are one form there (HEAD_JOIN in body-joins.js). The neck of the mesh was 423 mm round, too much for her.
    import field as FD_
    head_ = np.clip(FD_.Field(os.path.dirname(os.path.abspath(__file__)) + '/../../public/characters/ana-head.json', True)(q - EYES), -60, 60) + 60 * (1 - step(-48, -26, hh))
    slope_ = F[at] + 14 * step(-5, 35, hh); round_ = 4 + 10 * step(-.7, 0., -(q[:, 0] + 15) / np.maximum(np.hypot(q[:, 0] + 15, q[:, 2]), 1e-6)); e_ = np.maximum(round_ - np.abs(slope_ - head_), 0) / round_
    F[at] = np.minimum(slope_, head_) - e_ * e_ * round_ / 4
ease = (0 if WEAR else 1) * step(-75, -45, -hem) * (1 - step(4, 14, -hem)) * (np.abs(g[..., 2]) < 125) # the join, made even as cloth
for _ in range(3): F += ease * (gaussian_filter(F, 9 / H) - F)
if not WEAR: F -= 1. * step(-7, -4, -hem) * (1 - step(4, 14, -hem)) * (np.abs(g[..., 2]) < 90)
from distance import true_distance
kept = true_distance(F, H, BAND) # what the file keeps: at most 1 mm for each mm of way, so that a ray never steps through the surface
(np.where(cover(g) < -20, 60., kept) if WEAR and WEAR['kind'] == 'underwear' else kept).astype(np.float32).transpose(2, 1, 0).tofile(out + '/grid.f32') # x fastest
cloth = lambda p: map_coordinates(F, ((np.asarray(p) - lo) / H).T, order=1, mode='nearest')
def sway(p, e=2.): g_ = np.stack([cloth(p + e * a) - cloth(p - e * a) for a in np.eye(3)], 1); return g_ / np.maximum(np.linalg.norm(g_, axis=1, keepdims=True), 1e-9)
v, t, _, _ = marching_cubes(F, 0., spacing=(H,) * 3); v += lo; skin, near = v, cKDTree(v); m = ml.MeshSet(verbose=False); m.add_mesh(ml.Mesh(v, t)); m.meshing_remove_connected_component_by_face_number(mincomponentsize=20000); m.meshing_isotropic_explicit_remeshing(iterations=8, targetlen=ml.PureValue(15), adaptive=False) # the filter before takes away hollows inside the body, which nobody sees
W = np.array([[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]])
def onto(v):
    was = v
    for _ in range(4): v = v - sway(v) * np.clip(cloth(v), -6, 6)[:, None]
    lost = (np.abs(cloth(v)) > .5) | (np.linalg.norm(v - was, axis=1) > 8); v[lost] = skin[near.query(was[lost])[1]] # in a narrow place the slope leads away: take the nearest point of the fine surface
    print('  lost', lost.sum()); return v
# First all in small triangles, then large ones where the body is wide. A prism is at most 12 mm thick: with large triangles the toes and the armpit had cracks, because top and sole of the foot fell together.
KEEP = '(x>15 && y<95) || y<62 || (y>1190 && y<1335 && abs(z)>100 && abs(z)<190)'
m.compute_selection_by_condition_per_vertex(condselect='(%s) ? 0 : 1' % KEEP); m.compute_selection_transfer_vertex_to_face(inclusive=True); m.meshing_isotropic_explicit_remeshing(iterations=12, targetlen=ml.PureValue(EDGE), adaptive=False, selectedonly=True)
v, t = onto(m.current_mesh().vertex_matrix()), m.current_mesh().face_matrix()
N = sway(v); level = Body(load(sys.argv[1], False), None, 0)(v)[0]; c = v[t]; fn = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])
if (fn * N[t].mean(1)).sum(1).mean() < 0: t = t[:, ::-1]
# limb: 0 legs, 1 arms. share: how much the point goes with the limb
trunk = T(v)[0]; limb = np.stack([L(v)[0] for L in Ls], 1); names = [l['n'] for l in D['limbs']]
nearest = limb.argmin(1); d = limb.min(1); s = np.clip((trunk - d + 45) / 90, 0, 1); share = s * s * (3 - 2 * s)
thick = np.zeros((len(v), 2)); far = []
for w in W:
    at = np.einsum('k,nkd->nd', w, v[t]); e = cloth(at); e = np.sign(e) * np.minimum(np.abs(e), near.query(at)[0] + 1) # where many round parts join, the value inside is much more than the distance
    far.append(np.abs(e))
    for k in range(3): np.maximum.at(thick[:, 0], t[:, k], np.maximum(-0*e, -e)); np.maximum.at(thick[:, 1], t[:, k], np.maximum(0, e))
far = np.concatenate(far); thick = np.minimum(1.5 * thick + .8, 12)
# The nipples are drawn exactly by the shader (tipped() in suit-body.js), because the cells of 4 mm are too coarse for them. Here: the place that stands out most, forward and a little outward and down, its way out, and room in the prisms round it.
fine = []
if WEAR and WEAR['kind'] == 'skin':
    for s_ in (1, -1):
        k = (v[:, 2] * s_ > 40) & (v[:, 2] * s_ < 118) & (v[:, 1] > 1190) & (v[:, 1] < 1290) & (v[:, 0] > 60); q = np.nonzero((skin[:, 2] * s_ > 40) & (skin[:, 2] * s_ < 118) & (skin[:, 1] > 1190) & (skin[:, 1] < 1290) & (skin[:, 0] > 60))[0]
        w_ = np.array([1, -.10, .26 * s_]); w_ /= np.linalg.norm(w_); c_ = skin[q[(skin[q] @ w_).argmax()]][None]; c_ = c_ - sway(c_) * cloth(c_)[:, None]; n_ = sway(c_, 8.)[0]; n_ = n_ * .7 + w_ * .3; n_ /= np.linalg.norm(n_)
        fine.append([c_[0].tolist(), n_.tolist()]); d_ = np.linalg.norm(v - c_, axis=1); thick[:, 0] = np.maximum(thick[:, 0], 13 * (1 - step(26, 48, d_)))
    print('nipples, place and way', np.round(np.array(fine), 2).tolist())
# Which points the bones alone place well in all test poses: they need no field in the picture (the same bend as bent() in suit-body.js).
def bent(arc, q):
    A = np.array(arc); y = A[:, 1]; i = np.clip(np.searchsorted(y, q[:, 1]) - 1, 0, len(A) - 2); u = np.clip((q[:, 1] - y[i]) / (y[i + 1] - y[i]), 0, 1)
    def on(f, h): x = np.stack([(q[:, 0] - A[0, 0]) * f[:, 15], h, (q[:, 2] - A[0, 2]) * f[:, 15]], 1); return f[:, 12:15] + np.einsum('nrc,nc->nr', f[:, 3:12].reshape(-1, 3, 3), x)
    over = q[:, 1] - np.clip(q[:, 1], y[0], y[-1]); return on(A[i], over) * (1 - u)[:, None] + on(A[i + 1], over) * u[:, None]
foot = [next(p for p in l['parts'] if p['n'] == 'foot') if n_ == 'leg' else None for l, n_ in zip(D['limbs'], names)]
def withfoot(Q, n_, s_, q, p): # the foot turns about the ankle: it goes with its own bone, soft from 20 mm above the ankle to 25 mm below it (also in suit-body.js)
    if foot[n_] is None: return p
    a, b = [np.array(x['w' if s_ else 'v']).reshape(4, 3) for x in (foot[n_], next(x for x in Q['limbs'][n_]['parts'] if x['n'] == 'foot'))]
    y = Q_ANKLE; u = np.clip((y + 20 - q[:, 1]) / 45, 0, 1); u = (u * u * (3 - 2 * u))[:, None]; return p * (1 - u) + (b[0] + ((q - a[0]) @ a[1:].T) @ b[1:]) * u
Q_ANKLE = D['cuffs'][0] - 18
off = np.zeros(len(v)); left = v[:, 2] < 0
for file in sys.argv[4:]:
    Q = load(file, False); go = np.zeros_like(v)
    for n_ in range(len(names)):
        for s_ in (0, 1): k = (nearest == n_) & (left == bool(s_)); go[k] = withfoot(Q, n_, s_, v[k], bent(Q['limbs'][n_]['arcs'][s_], v[k]))
    p = bent(Q['arc'], v) * (1 - share[:, None]) + go * share[:, None]; off = np.maximum(off, np.abs(Body(Q, None, 0)(p)[0] - level))
sure = off < .6; print('points that need no field: %d of %d' % (sure.sum(), len(v)))
# Under a garment that is partly clear the suit goes in, so that it stays 3 mm inside the cloth. way in: from the points of the cloth near each corner, then even over the neighbours.
cp = np.fromfile(out + '/clothes/pos.f32', '<f4').reshape(-1, 3) * 1000.; ct = np.fromfile(out + '/clothes/tri.u32', '<u4').reshape(-1, 3); cq = np.fromfile(out + '/clothes/part.u8', 'u1'); ct = ct[np.isin(cq[ct[:, 0]], (2, 3))]; cs = np.concatenate([np.einsum('k,nkd->nd', w, cp[ct]) for w in W] + [cp[np.unique(ct)]]); cs = cs[cs[:, 1] < 1450]
cv = cloth(cs); need = cKDTree(cs[cv < 3]); value = 3.5 - cv[cv < 3]; into = np.zeros(len(v))
for j, l in enumerate(need.query_ball_point(v, 38)):
    if l: l = np.array(l); a = cs[cv < 3][l] - v[j]; side = np.linalg.norm(a - (a @ N[j])[:, None] * N[j], axis=1); a = side < 24; into[j] = (value[l][a] * (1 - (side[a] / 24) ** 4)).max(initial=0)
E_ = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); E_ = np.concatenate([E_, E_[:, ::-1]]); most = np.where(nearest_arm := np.array([names[i] == 'arm' for i in nearest]) & (share > .5), 16., np.where(share > .5, 26., 38.))
for _ in range(3): m_ = np.zeros(len(v)); c_ = np.zeros(len(v)); np.add.at(m_, E_[:, 0], into[E_[:, 1]]); np.add.at(c_, E_[:, 0], 1); into = np.maximum(into, .5 * into + .5 * m_ / np.maximum(c_, 1))
into = np.minimum(into, most); print('way in under the cloth, mm: mean %.1f, greatest %.1f' % (into.mean(), into.max()))
G = far.reshape(len(W), -1).max(0); print('triangles farther than a prism is thick:', (G > 12).sum(), np.hstack([v[t].mean(1).round(), G[:, None].round()])[G > 12].astype(int).tolist()); print('points', len(v), 'triangles', len(t), 'edge', EDGE, 'surface from the cage, mm: 95 %% %.2f, greatest %.2f' % (np.percentile(far, 95), far.max()), 'grid', n.tolist())
json.dump(dict(lo=lo.tolist(), size=size.tolist(), h=H, band=BAND, rest=v.ravel().tolist(), normal=N.ravel().tolist(), out=thick[:, 0].tolist(), into=thick[:, 1].tolist(), limb=[names[i] for i in nearest], share=share.tolist(), sure=sure.tolist(), level=level.tolist(), inside=into.tolist(), fine=fine, cage=t.ravel().tolist()), open(out + '/cage.json', 'w'))
