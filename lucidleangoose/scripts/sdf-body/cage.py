"""Stored distance and cage of the body in the plain suit, from the distance functions in the rest pose: python3 cage.py <shapes.json> <out folder>. Used by cage.mjs. No scan and no mesh goes in."""
import json, sys, numpy as np, pymeshlab as ml
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
from look import Body
def load(f):
    D = json.load(open(f))
    for l in D['limbs']: l['parts'] = [{**p, 'k': 18} if p['t'] == 'c' and p['bones'][0] == 'foot' else p for p in l['parts'] if own(p)] # the suit goes over the toes (also in suit-body.js)
    return D
own = lambda p: not any(b.startswith(('palm', 'index', 'middle', 'ring', 'little', 'thumb')) for b in p['bones'])
D = load(sys.argv[1]); out = sys.argv[2]; H, BAND, EDGE = 4., 16., float(sys.argv[3])
B = Body(D, None, 0); T = Body({**D, 'limbs': []}, None, 0); Ls = [Body({**D, 'trunk': [], 'limbs': [l]}, None, 0) for l in D['limbs']]
f = lambda p: B(p)[0]
def way(p, e=1.): g = np.stack([f(p + e * a) - f(p - e * a) for a in np.eye(3)], 1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
lo = np.floor((np.array([-150., -8, -300]) - BAND) / (8 * H)) * 8 * H; size = np.ceil((np.array([225., 1545, 300]) + BAND - lo) / (8 * H)).astype(int); n = size * 8 + 1
g = np.stack(np.meshgrid(*[lo[i] + H * np.arange(n[i]) for i in range(3)], indexing='ij'), -1); F = np.concatenate([f(s.reshape(-1, 3)) for s in np.array_split(g, 12)]).reshape(n)
F.astype(np.float32).transpose(2, 1, 0).tofile(out + '/grid.f32') # x fastest
v, t, _, _ = marching_cubes(F, 0., spacing=(H,) * 3); v += lo; m = ml.MeshSet(verbose=False); m.add_mesh(ml.Mesh(v, t)); m.meshing_remove_connected_component_by_face_number(mincomponentsize=20000); m.meshing_isotropic_explicit_remeshing(iterations=12, targetlen=ml.PureValue(EDGE), adaptive=True) # the filter before takes away hollows inside the body, which nobody sees
m.compute_selection_by_condition_per_vertex(condselect='y<95 && x>20'); m.compute_selection_transfer_vertex_to_face(inclusive=False); m.meshing_isotropic_explicit_remeshing(iterations=8, targetlen=ml.PureValue(15), adaptive=False, selectedonly=True) # the front of the foot is small: finer there
v, t = m.current_mesh().vertex_matrix(), m.current_mesh().face_matrix()
for _ in range(4): v -= way(v) * np.clip(f(v), -6, 6)[:, None]
N = way(v); c = v[t]; fn = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])
if (fn * N[t].mean(1)).sum(1).mean() < 0: t = t[:, ::-1]
# limb: 0 legs, 1 arms. share: how much the point goes with the limb
trunk = T(v)[0]; limb = np.stack([L(v)[0] for L in Ls], 1); names = [l['n'] for l in D['limbs']]
nearest = limb.argmin(1); d = limb.min(1); s = np.clip((trunk - d + 45) / 90, 0, 1); share = s * s * (3 - 2 * s)
W = np.array([[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]); thick = np.zeros((len(v), 2)); far = []
for w in W:
    e = f(np.einsum('k,nkd->nd', w, v[t])); far.append(np.abs(e))
    for k in range(3): np.maximum.at(thick[:, 0], t[:, k], np.maximum(-0*e, -e)); np.maximum.at(thick[:, 1], t[:, k], np.maximum(0, e))
far = np.concatenate(far); thick = np.minimum(1.5 * thick + .8, 9)
# Which points the bones alone place well in all test poses: they need no field in the picture (the same bend as bent() in suit-body.js).
def bent(arc, q):
    A = np.array(arc); y = A[:, 1]; i = np.clip(np.searchsorted(y, q[:, 1]) - 1, 0, len(A) - 2); u = np.clip((q[:, 1] - y[i]) / (y[i + 1] - y[i]), 0, 1)
    def on(f, h): x = np.stack([(q[:, 0] - A[0, 0]) * f[:, 15], h, (q[:, 2] - A[0, 2]) * f[:, 15]], 1); return f[:, 12:15] + np.einsum('nrc,nc->nr', f[:, 3:12].reshape(-1, 3, 3), x)
    over = q[:, 1] - np.clip(q[:, 1], y[0], y[-1]); return on(A[i], over) * (1 - u)[:, None] + on(A[i + 1], over) * u[:, None]
off = np.zeros(len(v)); left = v[:, 2] < 0
for file in sys.argv[4:]:
    Q = load(file); go = np.zeros_like(v)
    for n_ in range(len(names)):
        for s_ in (0, 1): k = (nearest == n_) & (left == bool(s_)); go[k] = bent(Q['limbs'][n_]['arcs'][s_], v[k])
    p = bent(Q['arc'], v) * (1 - share[:, None]) + go * share[:, None]; off = np.maximum(off, np.abs(Body(Q, None, 0)(p)[0]))
sure = off < .6; print('points that need no field: %d of %d' % (sure.sum(), len(v)))
print('points', len(v), 'triangles', len(t), 'edge', EDGE, 'surface from the cage, mm: 95 %% %.2f, greatest %.2f' % (np.percentile(far, 95), far.max()), 'grid', n.tolist())
json.dump(dict(lo=lo.tolist(), size=size.tolist(), h=H, band=BAND, rest=v.ravel().tolist(), normal=N.ravel().tolist(), out=thick[:, 0].tolist(), into=thick[:, 1].tolist(), limb=[names[i] for i in nearest], share=share.tolist(), sure=sure.tolist(), cage=t.ravel().tolist()), open(out + '/cage.json', 'w'))
