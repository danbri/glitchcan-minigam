"""Fourth step: the tetrahedra between bone and skin. python3 scripts/layers/tissue.py <work dir>, after fit.py. Writes public/characters/ana-flesh.bin.
Layers from the outside: fat (skin to fascia), the fascia sheet wrapped round all muscles, then muscle, bone and the rest. Record: docs/people-body/body-layers.md."""
import sys, json, pickle, struct; from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).parent))
import numpy as np, tetgen, parts, bind
from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter, map_coordinates; from skimage.measure import marching_cubes
from atlas import solid, signed, smooth, unit
work = Path(sys.argv[1]); d = pickle.load(open(work/'b.pkl', 'rb')); P, T, W, rest, thick, LIST = (d[k] for k in ('P', 'T', 'W', 'rest', 'thick', 'LIST'))
EDGE = float(sys.argv[2]) if len(sys.argv) > 2 else .036; SHEET = .006; flipz = np.array([1, 1, -1.]); rng = np.random.default_rng(3)
h = .004; lo = np.array([-.20, -.03, -.34]); n = np.ceil((np.array([.24, 1.62, .34])-lo)/h).astype(int)+1
grid = [lo[k]+h*np.arange(n[k]) for k in range(3)]
sample = lambda g, p, o=1: map_coordinates(g, ((p-lo)/h).T, order=o, mode='nearest')
# The part that is soft: the body without head, hands and feet. Those are rigid here.
sd = signed(solid(P, T, lo, h, n), h, 0); sd = gaussian_filter(sd, .8); Y = grid[1][None, :, None]; Z = abs(grid[2])[None, None, :]
CUTS = dict(neck=1.495, ankle=.085, wrist=.885)
body = np.maximum(sd, np.maximum(Y-CUTS['neck'], CUTS['ankle']-Y)); handy = (Z > .175) & (Y < CUTS['wrist']+.03); body = np.where(handy, np.maximum(body, np.where(Z > .19, CUTS['wrist']-Y, -1)), body)
body = np.where(Y < .825, np.maximum(body, .006-Z), body)  # the thighs touch in the rest pose; they are two bodies
body = gaussian_filter(body, 1.3); p, t, _, _ = marching_cubes(body, 0, spacing=(h,)*3, allow_degenerate=False); p = p+lo
import trimesh
m = trimesh.Trimesh(p, t); parts_ = m.split(only_watertight=False); m = max(parts_, key=lambda q: len(q.faces)); trimesh.repair.fix_normals(m); p, t = np.array(m.vertices), np.array(m.faces)
import pymeshlab as ml
def crossings(p, f): q = ml.MeshSet(verbose=False); q.add_mesh(ml.Mesh(p, f)); q.compute_selection_by_self_intersections_per_face(); return q.current_mesh().face_selection_array()
q = ml.MeshSet(verbose=False); q.add_mesh(ml.Mesh(p, t)); print('raw closed', m.is_watertight); q.meshing_isotropic_explicit_remeshing(iterations=12, targetlen=ml.PureValue(EDGE), checksurfdist=True, maxsurfdist=ml.PureValue(.004), featuredeg=60); S0, F = np.array(q.current_mesh().vertex_matrix()), np.array(q.current_mesh().face_matrix()); m = trimesh.Trimesh(S0, F, process=False); print('handles', (2-m.euler_number)//2, 'skin', len(S0), len(F), 'closed', m.is_watertight, 'edge mm', 1000*np.median(m.edges_unique_length))
# Move in: along the smoothed inward normal, by the thickness of the fat, not more than 45 % of the way to the middle.
g = np.stack([sample(np.gradient(body, h, axis=k), S0) for k in range(3)], 1); N = np.array(m.vertex_normals); N = unit(N+unit(g))
fatT = thick[cKDTree(P).query(S0)[1]]; e = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]
for k in range(3): fatT = .5*fatT+.5*np.bincount(e[:, 0], fatT[e[:, 1]], len(S0))/np.bincount(e[:, 0], minlength=len(S0)); q = np.stack([np.bincount(e[:, 0], N[e[:, 1], a], len(S0)) for a in range(3)], 1); N = unit(N+.5*unit(q))
deep = np.zeros(len(S0));
for a in np.linspace(.004, .06, 15): deep = np.maximum(deep, -sample(body, S0-N*a))
fatT = np.maximum(np.minimum(fatT, .5*deep), .0025); S1 = S0-N*fatT[:, None]; S2 = S1-N*SHEET
def crossing(p):
    """Triangles that turn over when the surface moves in."""
    a = np.cross(S0[F[:, 1]]-S0[F[:, 0]], S0[F[:, 2]]-S0[F[:, 0]]); b = np.cross(p[F[:, 1]]-p[F[:, 0]], p[F[:, 2]]-p[F[:, 0]]); return np.einsum('ij,ij->i', a, b) <= .15*np.linalg.norm(a, axis=1)*np.linalg.norm(b, axis=1)
for k in range(60): # where it folds, take less fat and smooth
    bad = crossing(S2) | crossing(S1) | crossings(S2, F)
    if not bad.any(): break
    v = np.unique(F[bad]); fatT[v] = np.maximum(.002, .85*fatT[v]); N[v] = unit(N[v]+.3*unit(np.stack([np.bincount(e[:, 0], N[e[:, 1], a], len(S0)) for a in range(3)], 1))[v]); S1 = S0-N*fatT[:, None]; S2 = S1-N*SHEET
print('skin crosses itself', int(crossings(S0, F).sum())); print('folds left', int(bad.sum()), 'after', k, 'fat mm', np.round(1000*np.percentile(fatT, [0, 10, 50, 90, 100]), 1))
# Solids of bones and of each muscle on the grid.
boneG = np.zeros(n, bool); boneId = np.full(n, -1, np.int16); musG = np.full(n, -1, np.int16); musclesN = [x for x in LIST if x['kind'] == 2]; link = []
for x in LIST:
    if x['kind'] not in (0, 2): continue
    for left in ((0, 1) if '@' in x['name'] else (0,)):
        q = x['p']*(flipz if left else 1); s = solid(q, x['tri'], lo, h, n)
        if x['kind'] == 0:
            s[tuple(np.rint((q-lo)/h).astype(int).clip(0, n-1).T)] = 1; boneG |= s; boneId[s] = len(link); link.append((x['name'], x['link'], left))
        else: musG[s & (musG < 0)] = 2*musclesN.index(x)+left
bd = signed(boneG, h, 0)
# Points on the bones and in the muscles, 20 to 30 mm apart, inside the fascia. They become nodes.
inner = trimesh.Trimesh(S2, F); inD = gaussian_filter(signed(solid(S2, F, lo, h, n), h, 0), .5)
def spread(mask, gap, taken, clear):
    c = np.argwhere(mask & (inD < -clear)); c = lo+h*c[rng.permutation(len(c))]; out = list(taken); tree = cKDTree(np.array(out)) if out else None; new = []
    for q in c:
        if tree is not None and tree.query(q)[0] < gap: continue
        if new and np.min(np.linalg.norm(np.array(new[-400:])-q, axis=1)) < gap: continue
        if len(new) > 400 and np.min(np.linalg.norm(np.array(new)-q, axis=1)) < gap: continue
        new.append(q)
    return new
bp = spread(abs(bd+.002) < .003, .026, [], .008); mp = spread((musG >= 0) & (bd > .008), .030, bp, .012); extra = np.array(bp+mp); print('bone points', len(bp), 'muscle points', len(mp))
tg = tetgen.TetGen(np.r_[S2, extra], F)
try: tg.tetrahedralize(plc=True, nobisect=True, quality=True, minratio=1.8, mindihedral=8, steinerleft=2500, quiet=True)
except Exception as err: print('tetgen', err); raise
X, E = np.array(tg.node), np.array(tg.elem)[:, :4]; assert np.allclose(X[:len(S2)], S2); print('inner nodes', len(X), 'tets', len(E))
# Prisms of the sheet and of the fat, each cut in three so that neighbours share the diagonal.
ns = len(S0); base = len(X); nodes = np.r_[X, S1, S0]; tri = np.sort(F, 1)
def prisms(a, b): return np.concatenate([np.stack([a[:, 0], a[:, 1], a[:, 2], b[:, 2]], 1), np.stack([a[:, 0], a[:, 1], b[:, 2], b[:, 1]], 1), np.stack([a[:, 0], b[:, 0], b[:, 1], b[:, 2]], 1)])
tets = np.r_[E, prisms(tri, tri+base), prisms(tri+base, tri+base+ns)]; kind = np.r_[np.zeros(len(E), int), np.full(3*len(F), 1), np.full(3*len(F), 2)]
vol = np.einsum('ij,ij->i', nodes[tets[:, 1]]-nodes[tets[:, 0]], np.cross(nodes[tets[:, 2]]-nodes[tets[:, 0]], nodes[tets[:, 3]]-nodes[tets[:, 0]]))/6
sgn = np.r_[np.sign(vol[:len(E)]), np.sign(vol[len(E):])]; flip = vol < 0; tets[flip] = tets[flip][:, [0, 2, 1, 3]]; vol = abs(vol)
print('volumes ml: inner %.0f sheet %.0f fat %.0f' % tuple(1e6*vol[kind == k].sum() for k in range(3)), 'smallest mm3', np.round(1e9*np.sort(vol)[:5], 2))
print('skin holds %.0f ml; the layers together %.0f ml' % (1e6*abs(trimesh.Trimesh(S0, F).volume), 1e6*vol.sum()))
# What each tetrahedron is made of: 20 points in it.
bary = rng.dirichlet(np.ones(4), 24); q = np.einsum('kj,tjc->tkc', bary, nodes[tets[:len(E)]]); ix = tuple(np.rint((q.reshape(-1, 3)-lo)/h).astype(int).clip(0, n-1).T); mg = musG[ix].reshape(len(E), -1); bg = boneG[ix].reshape(len(E), -1)
boneShare = np.r_[bg.mean(1), np.zeros(len(tets)-len(E))]; muscle = np.full(len(tets), 65535, int); mshare = np.zeros(len(tets))
for i in range(len(E)):
    c = np.bincount(mg[i][(mg[i] >= 0) & ~bg[i]], minlength=1)
    if c.max() > 0: muscle[i] = c.argmax(); mshare[i] = (mg[i] >= 0).mean()
# Fibres: along the muscle at that place (main direction of its nearest points), signed the same way.
fibre = np.zeros((len(tets), 3)); cen = nodes[tets].mean(1)
for j, x in enumerate(musclesN):
    for left in (0, 1):
        i = np.flatnonzero(muscle == 2*j+left)
        if not len(i): continue
        q = x['p']*(flipz if left else 1); ax = np.linalg.svd(q-q.mean(0), full_matrices=False)[2][0]; tr = cKDTree(q); L = np.ptp((q-q.mean(0))@ax)
        for a in i:
            near = q[tr.query_ball_point(cen[a], max(.03, .3*L))]
            if len(near) > 12: u, s_, v = np.linalg.svd(near-near.mean(0), full_matrices=False); f = v[0] if s_[0] > 1.25*s_[1] else ax
            else: f = ax
            fibre[a] = f*np.sign(f@ax or 1)
# Nodes that sit on bone, and the bone they follow. The rest follow no bone; for them the place that the skin weights give is only the reference.
names = sorted({(l, k) for _, l, k in link if l}, key=str); pin = np.full(len(nodes), -1); bi = np.full(len(nodes), -1); near = sample(bd, nodes)
idG = boneId.copy(); from scipy.ndimage import distance_transform_edt; _, ind = distance_transform_edt(~boneG, return_indices=True); idx = np.rint((nodes-lo)/h).astype(int).clip(0, n-1); own = boneId[tuple(ind[:, idx[:, 0], idx[:, 1], idx[:, 2]])]
onb = near < .004; onb[base:] = near[base:] < .001
ends = (nodes[:, 1] > CUTS['neck']-.012) | (nodes[:, 1] < CUTS['ankle']+.012); tr = {k: bind.Near(P[m_], bind.dense(P, W, rest)[m_]) for k, m_ in dict(arm=W[:, 7:13].sum(1) < .02, trunk=(W[:, [2, 3, 5, 6]].sum(1) < .02) & ~((W[:, 1:7].sum(1) > .5) & (P[:, 1] < 1.2)) & (P[:, 1] > .80), leg=W[:, 1:7].sum(1) < .02).items()}
wt = W[cKDTree(P).query(nodes)[1]]; armN = wt[:, 1:7].sum(1); legN = wt[:, 7:13].sum(1); 
# The forearm hangs next to the hip: below the armpit the way through the tissue says what is arm, not the nearest skin.
from scipy.sparse import csr_matrix; from scipy.sparse.csgraph import dijkstra
ij = np.unique(np.sort(np.concatenate([tets[:, [a, b]] for a in range(4) for b in range(a)]), axis=1), axis=0); G = csr_matrix((np.linalg.norm(nodes[ij[:, 0]]-nodes[ij[:, 1]], axis=1), (ij[:, 0], ij[:, 1])), shape=(len(nodes),)*2)
way = lambda at: dijkstra(G, directed=False, indices=int(np.linalg.norm(nodes-at, axis=1).argmin())); wr = np.array(rest[4]); fromHand = np.minimum(way([wr[0], CUTS['wrist'], wr[2]]), way([wr[0], CUTS['wrist'], -wr[2]])); isArm = fromHand < way([0, .98, 0])
armN = np.where(nodes[:, 1] < 1.2, 1.0*isArm, armN); print('arm nodes', int(isArm.sum()), 'lowest', nodes[isArm, 1].min()); zone = np.where((armN > .3) & (abs(nodes[:, 2]) > .12),0, np.where(nodes[:, 1] < .9, 2, 1)); ends |= (zone == 0) & (nodes[:, 1] < CUTS['wrist']+.012); D = np.zeros((len(nodes), bind.NM))  # the hand hangs next to the thigh
for z_, k in enumerate(('arm', 'trunk', 'leg')):
    if (zone == z_).any(): D[zone == z_] = tr[k](nodes[zone == z_])
b4, w4 = bind.top4(D); print('nodes', len(nodes), 'on bone', int(onb.sum()), 'at the cuts', int(ends.sum()), 'tets', len(tets), 'with muscle', int((mshare > .3).sum()), 'mostly bone', int((boneShare > .5).sum()))
links = []; follow = np.full(len(nodes), 65535)
for i in np.flatnonzero(onb & ~ends):
    nm, l, left = link[own[i]]
    if not l: continue
    if (l, left) not in links: links.append((l, left))
    follow[i] = links.index((l, left))
follow[ends] = 65534
arrays, blob = {}, bytearray()
def put(name, a):
    a = np.ascontiguousarray(a)
    while len(blob) % 4: blob.append(0)
    arrays[name] = [len(blob), a.size, a.dtype.str[1:]]; blob.extend(a.tobytes())
put('node.p', np.rint(nodes*2e4).astype('<i2')); put('node.b', b4); put('node.w', w4); put('node.on', follow.astype('<u2')); put('tet.i', tets.astype('<u2')); put('tet.kind', kind.astype(np.uint8)); put('tet.muscle', muscle.astype('<u2')); put('tet.share', np.rint(255*mshare).astype(np.uint8)); put('tet.bone', np.rint(255*boneShare).astype(np.uint8)); put('tet.fibre', np.rint(127*fibre).astype('i1'))
put('skin.i', (F+base+ns).astype('<u2')); put('fascia.i', (F+base).astype('<u2'))
head = dict(links=[[l, k] for l, k in links], muscles=len(musclesN), arrays=arrays); j = json.dumps(head, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4); Path('public/characters/ana-flesh.bin').write_bytes(b'LGF1'+struct.pack('<I', len(j))+j+blob); print(len(blob), 'bytes')
