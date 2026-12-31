"""The tissue volume of a body: tetrahedra from the inside to the skin. python3 scripts/layers/volume.py <body.json>
body.json: { skin, field, bones, muscles, cut: { neck, wrist, hand, crotch: m }, edge, out }. skin: file of the body surface (LGS1), field: its name in it. Nothing here is set by hand
for one person: the sizes come from the files. Record: docs/people-body/body-sdf.md, "The tissue volume"."""
import sys, json, gzip, struct
import numpy as np, tetgen, trimesh, pymeshlab as ml
from scipy.ndimage import binary_closing, binary_fill_holes, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
import scipy.sparse as sp
from scipy.sparse.linalg import splu
from skimage.measure import marching_cubes
job = json.load(open(sys.argv[1])); EDGE = job.get('edge', .03); H = .004; rng = np.random.default_rng(3)
def load(path):
    b = open(path, 'rb').read(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b; n = struct.unpack('<I', b[4:8])[0]; head = json.loads(b[8:8+n])
    T = dict(Uint8Array='u1', Uint16Array='<u2', Uint32Array='<u4', Int8Array='i1', Float32Array='<f4'); return head, {k: np.frombuffer(b, T[t], c, 8+n+o) for k, (o, c, t) in head['arrays'].items()}
def dense(q, m, bricks):
    """The whole grid of a body, in m. Empty cells: full band outside or inside."""
    s = np.array(q['size']); g = np.empty(8*s+1, 'f4'); g[:] = q['band']; bricks = bricks.reshape(-1, 9, 9, 9).transpose(0, 3, 2, 1); m = m.reshape(s[::-1]).transpose(2, 1, 0)
    for c in np.argwhere(m != 0): i = m[tuple(c)]; g[tuple(slice(8*a, 8*a+9) for a in c)] = -q['band'] if i == 1 else bricks[i-2]/127*q['band']
    return g
def at(q, g, p): return map_coordinates(g, ((p-np.array(q['lo']))/q['h']).T, order=1, mode='nearest')
head, a = load(job['skin']); i = next(k for k, b in enumerate(head['bodies']) if b['name'] == job['field']); body = head['bodies'][i]; skin = dense(body, a[f'map{i}'], a[f'bricks{i}'])
lo = np.array(body['lo'])-2*H; n = np.array(body['size'])*round(8*body['h']/H)+5; grid = np.stack(np.meshgrid(*[lo[k]+H*np.arange(n[k]) for k in range(3)], indexing='ij'), -1); Y, Z = grid[..., 1], grid[..., 2]
d = at(body, skin, grid.reshape(-1, 3)).reshape(n); cut = job['cut']; d = np.maximum(d, Y-cut['neck']); hands = (abs(Z) > cut['hand']) & (Y < cut['wrist']+.03); d = np.where(hands, np.maximum(d, cut['wrist']-Y), d)
d = np.where(Y < cut['crotch'], np.maximum(d, .003-abs(Z)), d)
# The fold of the armpit. In the surface of a standing person arm and trunk are one where they only touch, and then a raised arm pulls the side of the trunk with it.
# The space between them further down gives the place of the fold; it goes up to a quarter of the upper arm below the joint.
J = np.array(json.load(open(job['joints']))['rest'])
for sh, el in ((2, 3), (8, 9)):
    side, long = np.sign(J[sh][2]), J[sh][1]-J[el][1]; roof = J[sh][1]-job.get('armpit', .24)*long; w = side*Z; space = (d > 0) & (Y < roof) & (Y > J[sh][1]-.75*long) & (w > .05) & (w < abs(J[sh][2])+.02) & (abs(grid[..., 0]-J[sh][0]) < .07)
    q = grid[space]; x, y = q[:, 0]-J[sh][0], q[:, 1]-roof; A = np.stack([np.ones(len(q)), x, x*x, y], 1); fit = np.linalg.lstsq(A, q[:, 2], rcond=None)[0]; x, y = grid[..., 0]-J[sh][0], Y-roof
    mid = fit[0]+fit[1]*x+fit[2]*x*x+fit[3]*y; slit = .0035+.05*np.clip(-y, 0, .06)-abs(Z-mid); d = np.where((y < 0) & (y > -.12), np.maximum(d, slit), d)
d = np.pad(gaussian_filter(d, .7), 1, constant_values=.02); lo = lo-H; n = n+2
p, t, _, _ = marching_cubes(d, 0, spacing=(H,)*3, allow_degenerate=False); m = max(trimesh.Trimesh(p+lo, t).split(only_watertight=False), key=lambda q: len(q.faces)); trimesh.repair.fix_normals(m)
print('surface closed', m.is_watertight, 'holes through the body', round(1-m.euler_number/2), 'volume l', round(1000*m.volume, 2))
q = ml.MeshSet(verbose=False); q.add_mesh(ml.Mesh(m.vertices, m.faces)); q.meshing_isotropic_explicit_remeshing(iterations=12, targetlen=ml.PureValue(EDGE), checksurfdist=True, maxsurfdist=ml.PureValue(.003), featuredeg=70); m = trimesh.Trimesh(q.current_mesh().vertex_matrix(), q.current_mesh().face_matrix()); S, F = np.array(m.vertices), np.array(m.faces)
q = ml.MeshSet(verbose=False); q.add_mesh(ml.Mesh(S, F)); q.compute_selection_by_self_intersections_per_face(); print('remeshed: closed', m.is_watertight, 'nodes', len(S), 'triangles', len(F), 'crossings', int(q.current_mesh().face_selection_array().sum()), 'volume l', round(1000*m.volume, 2))
# Places in the bones. The nodes there go with one bone. Discs, fingers and the foot in the shoe do not hold tissue.
bh, ba = load(job['bones']); grown = lambda p: map_coordinates(d, ((p-lo)/H).T, order=1, mode='nearest'); points, owner, boneG = [], [], np.full(n, -1, 'i2'); names = []; flip = np.array([1, 1, -1.]); tree = cKDTree(S)
for k, b in enumerate(bh['bodies']):
    if b['name'].startswith(('d:', 'finger', 'shod', 'palm')): continue
    g = dense(b, ba[f'map{k}'], ba[f'bricks{k}']); s = max(1, round(.003/b['h'])); p = np.argwhere(g[::s, ::s, ::s] < -.0005)*s*b['h']+np.array(b['lo'])
    for left in range(1+bool(b['pair'])):
        key = b['name']+('/1' if left else ''); names += [key] if key not in names else []; q = p*(flip if left else 1); ix = np.rint((q-lo)/H).astype(int); ok = ((ix >= 0) & (ix < n)).all(1); q, ix = q[ok], ix[ok]; boneG[tuple(ix.T)] = names.index(key)
        q = q[(grown(q) < -.004) & (tree.query(q)[0] > .4*EDGE)]
        if not len(q): continue
        # The two ends first, then the point that is farthest from all others, until the bone is covered.
        c = q.mean(0); pick = [q[np.argmax(((q-c)**2).sum(1))]]; far = np.linalg.norm(q-pick[0], axis=1)
        if points: far = np.minimum(far, 1.6*cKDTree(np.array(points)).query(q)[0]); pick = [] if 1.6*cKDTree(np.array(points)).query(pick[0])[0] < .8*EDGE else pick
        while far.max() > .8*EDGE: j = far.argmax(); pick.append(q[j]); far = np.minimum(far, np.linalg.norm(q-q[j], axis=1))
        points += pick; owner += [names.index(key)]*len(pick)
points = np.array(points); print('places in bones', len(points), 'bones', len(names))
# Inner nodes on a body centred lattice, so that the inside has even cells.
c = EDGE*1.15; box = [np.arange(lo[k], lo[k]+H*n[k], c) for k in range(3)]; one = np.stack(np.meshgrid(*box, indexing='ij'), -1).reshape(-1, 3); lattice = np.r_[one, one+c/2]; deep = map_coordinates(d, ((lattice-lo)/H).T, order=1, mode='nearest'); far = np.minimum(tree.query(lattice)[0], cKDTree(points).query(lattice)[0]); lattice = lattice[(deep < -.003) & (far > .55*EDGE)]
g = tetgen.TetGen(np.r_[S, points, lattice], F); g.tetrahedralize(plc=True, nobisect=True, quality=True, minratio=1.6, mindihedral=10, steinerleft=3000, quiet=True); N, E = np.array(g.node), np.array(g.elem)[:, :4]
used = np.unique(E); back = np.full(len(N), -1); back[used] = np.arange(len(used)); assert np.array_equal(used[:len(S)], np.arange(len(S))); N, E = N[used], back[E]; vol = np.einsum('ij,ij->i', N[E[:, 1]]-N[E[:, 0]], np.cross(N[E[:, 2]]-N[E[:, 0]], N[E[:, 3]]-N[E[:, 0]]))/6; E[vol < 0] = E[vol < 0][:, [0, 2, 1, 3]]; vol = abs(vol)
P = N[E]; rms = np.sqrt(sum(((P[:, i]-P[:, j])**2).sum(1) for i, j in ((0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)))/6); good = 6*np.sqrt(2)*vol/rms**3
print('nodes', len(N), 'tetrahedra', len(E), 'volume l', round(1000*vol.sum(), 2), 'quality (1: regular) least, 1 %, median', np.round(np.percentile(good, [0, 1, 50]), 3))
e = np.abs(at(body, skin, trimesh.Trimesh(S, F).sample(20000))); print('surface to the skin, mm: median, 95 %, most', np.round(1000*np.percentile(e, [50, 95, 100]), 2))
# Which nodes a bone holds (-1: none), and the shares of the bones for each node: heat that flows from each bone through the tetrahedra.
hold = np.full(len(N), -1, 'i2'); near, j = cKDTree(points).query(N); hold[near < 1e-7] = np.array(owner)[j[near < 1e-7]]
caps = np.zeros(len(N), bool); caps[:len(S)] = (S[:, 1] > cut['neck']-.004) | ((abs(S[:, 2]) > cut['hand']) & (S[:, 1] < cut['wrist']+.004) & (S[:, 1] > cut['wrist']-.02))
P = N[E]; e = P[:, 1:]-P[:, :1]; G = np.linalg.inv(e.transpose(0, 2, 1)); G = np.concatenate([-G.sum(1, keepdims=True), G], 1); K = np.einsum('tik,tjk,t->tij', G, G, vol)
A = sp.csr_matrix((K.ravel(), (np.repeat(E, 4, 1).ravel(), np.tile(E, (1, 4)).ravel())), (len(N),)*2); free = hold < 0; solve = splu(A[free][:, free].tocsc()); share = np.zeros((len(N), len(names)))
for b in range(len(names)): share[hold == b, b] = 1
share[free] = np.maximum(0, solve.solve(-A[free][:, ~free] @ share[~free])); top = np.argsort(-share, 1)[:, :4]; w = np.take_along_axis(share, top, 1); w /= w.sum(1, keepdims=True)
# How firmly a bone holds a node: loosely where another limb bone is near, because the ends of two bones slide on each other and the tetrahedra between them cannot.
limb = np.array([next((i+1+10*b.endswith('/1') for i, l in enumerate((('humerus',), ('ulna', 'radius'), ('femur',), ('shin', 'patella'), ('foot',))) if b.split('/')[0] in l), 0) for b in names]); firm = np.zeros(len(N), 'f4'); on = np.nonzero(~free)[0]; gap = np.full(len(on), 9.)
for l in set(limb):
    a = limb[hold[on]] == l; gap[a] = cKDTree(N[on[~a]]).query(N[on[a]])[0]
# The space of a joint: no tetrahedron goes from one bone only to the other bone, and none is in the narrow place between them.
kind = np.where(hold >= 0, limb[hold], -1)[E]; bridge = (kind >= 0).all(1) & (kind.min(1) != kind.max(1)); mid = N[E].mean(1); two = np.sort(np.stack([cKDTree(lo+H*np.argwhere(np.isin(boneG, np.nonzero(limb == l)[0]))).query(mid)[0] for l in sorted(set(limb))], 1), 1)[:, 1]
face = (E < len(S)).sum(1) >= 3 # these carry the skin and stay
bridge |= (two < job.get('space', .015)) & ~(E < len(S)).any(1); low_ = np.where(kind < 0, 999, kind).min(1); bridge = (bridge | (kind.max(1) >= 0) & (low_ != kind.max(1))) & ~face; left_ = np.bincount(E[~bridge].ravel(), minlength=len(N)) == 0; bridge &= ~left_[E].any(1); E, vol = E[~bridge], vol[~bridge]; print('tetrahedra taken out of the joints', int(bridge.sum()), 'nodes without a cell', len(N)-len(np.unique(E)))
near_, far_ = job.get('joint', [.004, .02]); s = ((gap-near_)/far_).clip(0, 1); firm[on] = .01+.99*s*s*(3-2*s); firm[caps] = 1; front = np.array([b.startswith('patella') for b in names]); firm[on[front[hold[on]]]] = .6 # the knee cap lies under the skin and pushes it
# In one direction a bone holds otherwise. Beside a joint: firmly away from the joint, loosely round it. On the shaft of the upper arm and the thigh: loosely along the bone, so that muscles slide on it.
way = np.zeros((len(N), 4), 'f4'); rub = job.get('rub', 1); hinge = lambda v, z: v*np.array([1, 1, 0 if z else 1]); ways = {1: (2, 3), 2: (3, 3), 3: (10, 11), 4: (11, 12), 5: (12, 12), 11: (8, 9), 12: (9, 9), 13: (13, 14), 14: (14, 15), 15: (15, 15)}
for i in on:
    l = limb[hold[i]]
    if l == 0 and firm[i] > .9: continue
    if firm[i] < .9 and not names[hold[i]].startswith('patella'):
        c = [2, 3, 8, 9, 10, 11, 13, 14]; j = c[int(np.argmin(np.linalg.norm(J[c]-N[i], axis=1)))]; v = hinge(N[i]-J[j], j in (3, 9, 11, 14)); far = np.linalg.norm(v)
        if far > .006: way[i] = [*(v/far), 1-firm[i]]
    elif l % 10 in (1, 3):
        a, b = J[ways[l][0]], J[ways[l][1]]; t = (N[i]-a)@(b-a)/((b-a)@(b-a)); s = np.clip(min(t-.14, .86-t)/.12, 0, 1); way[i] = [*((b-a)/np.linalg.norm(b-a)), -(1-rub)*s*s*(3-2*s)*firm[i]]
print('nodes held loosely', int((firm[on] < .5).sum()), 'of these firmly away from the joint', int((way[:, 3] > .5).sum()), 'free along a shaft', int((way[:, 3] < -.5).sum()))
# What each tetrahedron is made of: bone, muscle and its group with the direction of the fibres, other tissue.
mh, ma = load(job['muscles']); M = mh['muscles']; G3 = np.stack(np.meshgrid(*[np.arange(0, 8, 2)+.5]*3, indexing='ij'), -1).reshape(-1, 3); cor = ma['corner'].reshape(-1, 3); cell = ma['cell'].reshape(-1, 8); br = ma['bricks'].reshape(-1, 9, 9, 9); musG = np.full(n, -1, 'i2'); lists = []
for k, q in enumerate(M['groups']):
    c = slice(q['first'], q['first']+q['count']); at0 = cor[cell[c, 0]]; ins = br[c][:, ::2, ::2, ::2][:, :4, :4, :4] < 0; i, z, y, x = np.nonzero(ins); p = at0[i]+2*M['h']*np.stack([x, y, z], 1)
    for left in (0, 1): ix = np.rint((p*(flip if left else 1)-lo)/H).astype(int).clip(0, n-1); musG[tuple(ix.T)] = 2*k+left; lists.append(p*(flip if left else 1))
for k in np.unique(musG[musG >= 0]): # the file has only the cells near the surface of a muscle
    full = binary_fill_holes(binary_closing(np.pad(musG == k, 3), iterations=2))[3:-3, 3:-3, 3:-3]; musG[full & (musG < 0)] = k; lists[k] = lo+H*np.argwhere(full)
bary = rng.dirichlet(np.ones(4), 24); ix = tuple(np.rint((np.einsum('kj,tjc->tkc', bary, N[E]).reshape(-1, 3)-lo)/H).astype(int).clip(0, n-1).T); mg, bg = musG[ix].reshape(len(E), -1), boneG[ix].reshape(len(E), -1) >= 0
group = np.full(len(E), 255, 'u1'); has = (mg >= 0) & ~bg; cen = N[E].mean(1); fibre = np.zeros((len(E), 3))
for t in np.nonzero(has.any(1))[0]: group[t] = np.bincount(mg[t][has[t]]).argmax()
for k, p in enumerate(lists): # fibres: the longest direction of the muscle near that place
    own = np.nonzero(group == k)[0]
    if not len(own) or len(p) < 20: continue
    p = p[rng.permutation(len(p))[:1500]]; q = p[None]-cen[own][:, None]; u = np.exp(-(q**2).sum(2)/(2*.05**2)); q -= (q*u[..., None]).sum(1, keepdims=True)/u.sum(1)[:, None, None]; _, v = np.linalg.eigh(np.einsum('tk,tki,tkj->tij', u, q, q)); fibre[own] = v[:, :, 2]
print('volume l: bone %.2f muscle %.2f other %.2f' % (1000*(vol*bg.mean(1)).sum(), 1000*(vol*has.mean(1)).sum(), 1000*(vol*(1-bg.mean(1)-has.mean(1))).sum()), 'nodes on bones', int((hold >= 0).sum()), 'on the ends', int(caps.sum()))
if len(N) > 65536 or len(names) > 256:
    raise ValueError('Volume exceeds packed index capacity')
arrays = dict(node=N.astype('<f4'), hold=np.where(caps, -2, hold).astype('<i2').view('<u2'), firm=firm, way=way.ravel(), bone=top.astype('u1'), share=w.astype('<f4'), tet=E.astype('<u2'), skin=F.astype('<u2'), group=group, made=np.round(255*np.stack([bg.mean(1), has.mean(1)], 1)).astype('u1'), fibre=np.round(127*fibre).astype('i1'))
T = {'<f4': 'Float32Array', '<u2': 'Uint16Array', '|u1': 'Uint8Array', '|i1': 'Int8Array'}; table, blob = {}, b''
for k, v in arrays.items(): table[k] = [len(blob), int(v.size), T[v.dtype.str]]; blob += v.tobytes(); blob += b'\0'*(-len(blob) % 8)
text = json.dumps(dict(bodies=[], volume=dict(bones=names, groups=[g['name'] for g in M['groups']]), arrays=table)).encode(); text += b' '*(-len(text) % 8); open(job['out'], 'wb').write(gzip.compress(b'LGS1'+struct.pack('<I', len(text))+text+blob, 9, mtime=0)); print('file', job['out'])
np.savez(job['out']+'.npz', lo=lo, h=H, bone=boneG, muscle=musG, names=names, groups=[g['name'] for g in M['groups']], skin=d.astype('f4'))
