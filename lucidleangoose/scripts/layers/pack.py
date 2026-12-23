"""Third step: write the surfaces of all layers for src/engine/characters/body-layers.js. python3 scripts/layers/pack.py <work dir>. Writes public/characters/ana-layers.bin (LGL1: JSON head, then arrays).
Bones, tendons, muscles: the right side and the middle; the reader mirrors them. The skin is whole. Record: docs/people-body/body-layers.md."""
import sys, json, pickle, struct; from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).parent))
import numpy as np, trimesh, fast_simplification, parts, bind
from atlas import fat, smooth, unit
work = Path(sys.argv[1]); d = pickle.load(open(work/'b.pkl', 'rb')); rest = d['rest']; P, T, W = d['P'], d['T'], d['W']; OUT = Path('public/characters'); SHARE = .42  # part of the triangles of build.py that is kept
D = bind.dense(P, W, rest); arms = W[:, 1:7].sum(1); legs = W[:, 7:13].sum(1); some = {'leg': arms < .02, 'arm': legs < .02, 'trunk': (W[:, 3]+W[:, 6] < .02) & (P[:, 1] > .80)}; NEAR = {k: bind.Near(P[m], D[m]) for k, m in some.items()}
def normals(p, t):
    n = np.zeros_like(p); c = np.cross(p[t[:, 1]]-p[t[:, 0]], p[t[:, 2]]-p[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], c)
    return unit(n)
arrays, blob = {}, bytearray()
def put(name, a):
    a = np.ascontiguousarray(a)
    while len(blob) % 4: blob.append(0)
    arrays[name] = [len(blob), a.size, a.dtype.str[1:]]; blob.extend(a.tobytes())
q15 = lambda p: np.rint(p*1e4).astype('<i2')  # 0.1 mm
# Skin and the surface of the fat (the same points, moved in along the normal).
hand = W[:, 3]+W[:, 6]; keep = ~((hand > .985) & (P[:, 1] < rest[4][1]-.045)) & (P[:, 1] < 1.475); use = keep[T].all(1); T2 = T[use]; ids = np.unique(T2); back = -np.ones(len(P), int); back[ids] = np.arange(len(ids)); T2 = back[T2]; S = P[ids]; N = normals(P, T)[ids]; bi, bw = bind.top4(D[ids]); th = d['thick'][ids]
arm = W[ids][:, 1:7].sum(1); leg = W[ids][:, 7:13].sum(1); x, y, z = S.T; az = abs(z)
# Underwear: distance (m) inside the edge of the cloth, positive inside. The same rule for each pixel is hem() in src/engine/characters/layer-gpu.js; here it only selects triangles. A sports top with wide straps, and briefs.
low = np.minimum
neckline = 1.335-.030*(1-smooth(.02, .075, az)) ; body_ = low(y-1.115, neckline-y); armhole = .150-.030*smooth(1.27, 1.34, y)-az; strap = low(low(.026-abs(az-.082), y-1.28), 1.47-y); topF = np.maximum(low(body_, np.where(y > 1.262, armhole, .05)), strap)
leg_line = .868+.115*smooth(.035, .165, az)+(.012*(x > 0)-.022*(x < 0)); briefF = low(low(1.005-y, y-leg_line), .05); wearF = low(np.maximum(topF, briefF), .3*(.38-arm))  # never on the arm
# The cloth of the underwear is smooth: it does not follow the skin into hollows, and it lies 2 to 4 mm outside.
import scipy.sparse as sp
def smoother(p, t, n):
    i = np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]; A = sp.csr_matrix((np.ones(2*len(i)), (np.r_[i[:, 0], i[:, 1]], np.r_[i[:, 1], i[:, 0]])), shape=(n, n)); A.data[:] = 1; d = np.maximum(1, np.asarray(A.sum(1)).ravel()); return lambda q: (A@q)/(d[:, None] if q.ndim > 1 else d)
SM = smoother(S, T2, len(S)); lift = .0025+.003*(1-smooth(.03, .06, az))*(1-smooth(.92, .95, y)); C = S+N*lift[:, None]
for k in range(240): C = SM(C)*.6+C*.4; h_ = np.einsum('ij,ij->i', C-S, N); C += N*np.maximum(0, lift-h_)[:, None]; C = C*(wearF > -.02)[:, None]+(S+N*lift[:, None])*(wearF <= -.02)[:, None]
put('wear.p', q15(C)); put('wear.a', np.rint(255*np.clip(arm, 0, 1)).astype(np.uint8)); put('wear.f', np.rint(wearF*1e4).clip(-3000, 3000).astype('<i2'))
# Clothes of the figure mesh: where they lie inside the skin or nearer than 3 mm, move them out (rest pose).
fig = json.load(open(work/'../ana.json')); fp = np.array(fig['pos']).reshape(-1, 3); fb = np.array(fig['bone']).reshape(-1, 6); fw = np.array(fig['wt']).reshape(-1, 6); fi = np.concatenate([np.array(v) for _, v in fig['lists']]).reshape(-1, 3); isarm = (fw*((fb == 2) | (fb == 3) | (fb == 4) | (fb == 8) | (fb == 9) | ((fb >= 17) & (fb < 109)))).sum(1) > .5; hands_ = (fw*(fb >= 45)).sum(1) > .02
from scipy.spatial import cKDTree
def gap(p):
    """Height over the skin along its normal, and that normal."""
    h, nn_ = np.zeros(len(p)), np.zeros_like(p)
    for m, sel in ((isarm, arm > .35), (~isarm, arm < .65)): tr = cKDTree(S[sel]); dist, i = tr.query(p[m], k=4); n4, s4 = N[sel][i], S[sel][i]; w = 1/(dist+.002)**2; w /= w.sum(1, keepdims=True); nn_[m] = unit((n4*w[..., None]).sum(1)); h[m] = (np.einsum('ijk,ijk->ij', p[m][:, None]-s4, n4)*w).sum(1)
    return h, nn_
key = np.unique(np.round(fp, 4), axis=0, return_inverse=True)[1]; nk = key.max()+1; fs = smoother(None, key[fi], nk); mean = lambda v: np.stack([np.bincount(key, v[:, k], nk) for k in range(3)], 1)/np.bincount(key, minlength=nk)[:, None]; mv = np.zeros((nk, 3)); foot_ = (fp[:, 1] < .115) | (fp[:, 1] > 1.45); h0 = gap(fp)[0]
for k in range(40):
    h, nn_ = gap(fp+mv[key]); need = np.where(hands_ | foot_, 0, np.maximum(0, .0035-h)); mv += mean(nn_*need[:, None]); mv = mv*.75+fs(mv)*.25 if k < 34 else mv
mv[np.unique(key[hands_])] = 0; h1 = gap(fp+mv[key])[0]; body_c = ~hands_ & ~foot_; print('clothes inside the skin: before %.1f %% (worst %.1f mm), after %.1f %% (worst %.1f mm); moved up to %.1f mm' % (100*(h0[body_c] < 0).mean(), -1000*h0[body_c].min(), 100*(h1[body_c] < 0).mean(), -1000*h1[body_c].min(), 1000*np.linalg.norm(mv, axis=1).max()))
put('cloth.d', np.rint(mv[key]*1e5).astype('<i2'))
put('skin.p', q15(S)); put('skin.n', np.rint(N*127).astype('i1')); put('skin.b', bi); put('skin.w', bw); put('skin.i', T2.astype('<u2')); put('skin.fat', np.rint(th*1e4).clip(0, 65535).astype('<u2')); put('skin.zone', np.rint(255*np.clip(leg, 0, 1)).astype(np.uint8))
# Parts.
HB = [(x['p'], int(x['link'].split(':')[1]) if ':' in x['link'] else 0) for x in d['LIST'] if x['link'] and (x['link'] == 'palm' or x['link'].startswith('finger'))]; hq = np.concatenate([a for a, b in HB]); hi = np.concatenate([np.full(len(a), b) for a, b in HB]); ht = bind.cKDTree(hq)
def near_all(p, limb):
    o = NEAR[limb](p)
    if limb != 'arm': return o
    w = o[:, 4].copy(); o[:, 4] = 0; dist, i = ht.query(p, k=8); g = 1/(dist+.002)**2; g /= g.sum(1, keepdims=True)
    for k in range(8): np.add.at(o, (np.arange(len(p)), bind.BONES+hi[i[:, k]]), w*g[:, k])
    return o
head = {'parts': []}; pp, nn, bb, ww, dd, tt = [], [], [], [], [], []; count = 0; start = 0
for g in d['LIST']:
    p, t = g['p'], g['tri']
    if len(t) > 120: p, t = fast_simplification.simplify(p.astype(np.float32), t.astype(np.int64), target_count=max(120, int(len(t)*SHARE)), agg=4); p = p.astype(float)
    n = normals(p, t); v = np.einsum('ij,ij->i', p[t[:, 0]], np.cross(p[t[:, 1]], p[t[:, 2]])).sum()
    if v < 0: n = -n; t = t[:, ::-1]
    c = p-p.mean(0); ax = np.linalg.svd(c, full_matrices=False)[2][0]; ax = ax*np.sign(ax[1] or 1); i4, w4 = bind.top4(near_all(p, parts.limb(g['name'])))
    pp.append(q15(p)); nn.append(np.rint(n*127).astype('i1')); bb.append(i4); ww.append(w4); tt.append(t+count); e = dict(n=g['name'], k=g['kind'], v=[count, len(p)], t=[start*3, 3*len(t)])
    if g['link']: e['l'] = g['link']
    if g['kind'] == 2: e['a'] = [round(float(x), 3) for x in ax]; e['vol'] = round(abs(v)/6*1e6, 1); e['r'] = parts.drive(g['name'], 'right'); e['f'] = parts.drive(g['name'], 'left')
    head['parts'].append(e); count += len(p); start += len(t)
put('part.p', np.concatenate(pp)); put('part.n', np.concatenate(nn)); put('part.b', np.concatenate(bb)); put('part.w', np.concatenate(ww)); put('part.i', np.concatenate(tt).astype('<u4'))
head['mirror'] = [bind.mirror_bone(b) for b in range(bind.NM)]
# Rest places for the extra bones of src/engine/characters/layer-rig.js.
get = lambda n: next(x['p'] for x in d['LIST'] if x['name'] == n); r3 = lambda v: [round(float(x), 5) for x in v]
disc = [get('intervertebral disk of '+v).mean(0) for v in parts.VERT[1:-1]]
cl = get('@ clavicle'); sc = get('@ scapula'); ra = get('@ radius'); ul = get('@ ulna'); pa = get('@ patella'); fe = get('@ femur')
head['rest'] = dict(disc=[r3([v[0], v[1], 0]) for v in disc], atlas=r3(get('atlas').mean(0)*[1, 1, 0]), sc=r3(cl[cl[:, 2].argmin()]), ac=r3(cl[cl[:, 2].argmax()]), radius=[r3(ra[ra[:, 1] > ra[:, 1].max()-.01].mean(0)), r3(ul[ul[:, 1] < ul[:, 1].min()+.01].mean(0))], patella=r3(pa.mean(0)), toes=r3(np.mean([x['p'].mean(0) for x in d['LIST'] if x['name'].startswith('proximal phalanx of @') and x['name'].endswith('toe')], 0)))
head['arrays'] = arrays; j = json.dumps(head, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4); (OUT/'ana-layers.bin').write_bytes(b'LGL1'+struct.pack('<I', len(j))+j+blob); print(len(j), 'head', len(blob), 'bytes', count, 'part points', len(S), 'skin points')
