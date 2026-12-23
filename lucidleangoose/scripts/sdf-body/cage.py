"""Stored distance and cage of the body in the plain suit, from the distance functions in the rest pose: python3 cage.py <shapes.json> <out folder>. Used by cage.mjs. No scan and no mesh goes in."""
import json, sys, numpy as np, pymeshlab as ml
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
from look import Body
D = json.load(open(sys.argv[1])); out = sys.argv[2]; H, BAND, EDGE = 4., 16., float(sys.argv[3]) if len(sys.argv) > 3 else 26.
own = lambda p: not any(b.startswith(('palm', 'index', 'middle', 'ring', 'little', 'thumb')) for b in p['bones'])
for l in D['limbs']: l['parts'] = [p for p in l['parts'] if own(p)]
B = Body(D, None, 0); T = Body({**D, 'limbs': []}, None, 0); Ls = [Body({**D, 'trunk': [], 'limbs': [l]}, None, 0) for l in D['limbs']]
f = lambda p: B(p)[0]
def way(p, e=1.): g = np.stack([f(p + e * a) - f(p - e * a) for a in np.eye(3)], 1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
lo = np.floor((np.array([-150., -8, -300]) - BAND) / (8 * H)) * 8 * H; size = np.ceil((np.array([225., 1545, 300]) + BAND - lo) / (8 * H)).astype(int); n = size * 8 + 1
g = np.stack(np.meshgrid(*[lo[i] + H * np.arange(n[i]) for i in range(3)], indexing='ij'), -1); F = np.concatenate([f(s.reshape(-1, 3)) for s in np.array_split(g, 12)]).reshape(n)
F.astype(np.float32).transpose(2, 1, 0).tofile(out + '/grid.f32') # x fastest
v, t, _, _ = marching_cubes(F, 0., spacing=(H,) * 3); v += lo; m = ml.MeshSet(verbose=False); m.add_mesh(ml.Mesh(v, t)); m.meshing_remove_connected_component_by_face_number(mincomponentsize=20000); m.meshing_isotropic_explicit_remeshing(iterations=12, targetlen=ml.PureValue(EDGE), adaptive=True) # the filter before takes away hollows inside the body, which nobody sees
v, t = m.current_mesh().vertex_matrix(), m.current_mesh().face_matrix()
for _ in range(4): v -= way(v) * np.clip(f(v), -6, 6)[:, None]
N = way(v); c = v[t]; fn = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])
if (fn * N[t].mean(1)).sum(1).mean() < 0: t = t[:, ::-1]
# limb: 0 legs, 1 arms. share: how much the point goes with the limb
trunk = T(v)[0]; limb = np.stack([L(v)[0] for L in Ls], 1); names = [l['n'] for l in D['limbs']]
nearest = limb.argmin(1); d = limb.min(1); s = np.clip((trunk - d + 25) / 50, 0, 1); share = s * s * (3 - 2 * s)
W = np.array([[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]); thick = np.zeros((len(v), 2)); far = []
for w in W:
    e = f(np.einsum('k,nkd->nd', w, v[t])); far.append(np.abs(e))
    for k in range(3): np.maximum.at(thick[:, 0], t[:, k], np.maximum(-0*e, -e)); np.maximum.at(thick[:, 1], t[:, k], np.maximum(0, e))
far = np.concatenate(far); thick = np.minimum(1.5 * thick + .8, 9)
print('points', len(v), 'triangles', len(t), 'edge', EDGE, 'surface from the cage, mm: 95 %% %.2f, greatest %.2f' % (np.percentile(far, 95), far.max()), 'grid', n.tolist())
json.dump(dict(lo=lo.tolist(), size=size.tolist(), h=H, band=BAND, rest=v.ravel().tolist(), normal=N.ravel().tolist(), out=thick[:, 0].tolist(), into=thick[:, 1].tolist(), limb=[names[i] for i in nearest], share=share.tolist(), cage=t.ravel().tolist()), open(out + '/cage.json', 'w'))
