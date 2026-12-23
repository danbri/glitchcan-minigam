"""Brain, lungs, heart, diaphragm, liver, stomach, kidneys and bowel as simple closed volumes: python3 scripts/layers/organs.py <body.json> <out.bin> [cut.png]
Our own shapes, not a scan: each one is a part of the free room inside the bones and the muscles of this body, and its size is changed until it has the
volume of the reference woman (VOLUME, ml). So another body needs no hand work. body.json: as for volume.py, run that first; skull: the file of the skull.
Record: docs/people-body/body-sdf.md, "Organs"."""
import sys, json, gzip, struct
import numpy as np
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter, label, map_coordinates
from scipy.spatial import cKDTree
from skimage.morphology import convex_hull_image
job = json.load(open(sys.argv[1])); G = np.load(job['out']+'.npz'); BAND = .008
# ml, with the blood and the content that a living organ has. Brain, heart, liver, stomach, bowel: near the reference woman of ICRP publication 89; lungs: at the end of a quiet breath out.
VOLUME = dict(kidneys=280, diaphragm=0, brain=1250, lungs=2600, heart=480, liver=1400, stomach=350, smallbowel=850, largebowel=650)
def load(path):
    b = open(path, 'rb').read(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b; n = struct.unpack('<I', b[4:8])[0]; head = json.loads(b[8:8+n])
    T = dict(Uint8Array='u1', Uint16Array='<u2', Uint32Array='<u4', Int8Array='i1', Float32Array='<f4'); return head, {k: np.frombuffer(b, T[t], c, 8+n+o) for k, (o, c, t) in head['arrays'].items()}
smin = lambda a, b, k=.006: -k*np.logaddexp(-a/k, -b/k); smax = lambda a, b, k=.004: -smin(-a, -b, k)
def signed(mask, h): return np.where(mask, -edt(mask), edt(~mask)).astype('f4')*h+np.where(mask, .5, -.5)*h
def fit(make, want, lo, hi, h, way=1):
    """The shape of the family `make` that holds `want` ml."""
    for _ in range(14):
        m = (lo+hi)/2; v = (make(m) < 0).sum()*h**3*1e6
        if way*(v-want) < 0: lo = m
        else: hi = m
    return make((lo+hi)/2)
out = []
# ---- trunk
H = .003; names, groups = list(G['names']), list(G['groups']); low, high = np.array([-.17, .90, -.20]), np.array([.17, 1.47, .20]); n = np.round((high-low)/H).astype(int); P = np.stack(np.meshgrid(*[low[k]+H*np.arange(n[k]) for k in range(3)], indexing='ij'), -1); X, Y, Z = P[..., 0], P[..., 1], P[..., 2]
ix = tuple(np.rint((P-G['lo'])/float(G['h'])).astype(int).clip(0, np.array(G['bone'].shape)-1).reshape(-1, 3).T); bone, mus, skin = (G[k][ix].reshape(n) for k in ('bone', 'muscle', 'skin'))
trunk = np.isin(bone, [i for i, k in enumerate(names) if k.startswith(('chest', 'v:', 'pelvis'))]); wall = trunk | np.isin(mus, [2*i+s for i, g in enumerate(groups) if g in ('abdomen', 'sinew trunk') for s in (0, 1)]); solid = trunk | (mus >= 0)
hull = np.zeros(n, bool)
for j in range(n[1]):
    s = wall[:, j] & (abs(Z[:, j]) < .16)
    if s.sum() > 20: hull[:, j] = convex_hull_image(s)
hull &= skin < -.012; room = np.maximum(signed(hull, H), .0045-edt(~solid)*H); room = gaussian_filter(room, 1.8) # below 0: free room, with 3 mm to the walls
# breathing: how near each place comes to a bone at rest, in a quiet and in a deep breath. way: the movement of the organ in one quiet breath (n + 3).
import subprocess, tempfile, os
with tempfile.TemporaryDirectory() as t_: subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'breath-grid.mjs'), t_+'/g', str(H), *map(str, low), *map(str, n)], check=True); g_ = np.fromfile(t_+'/g', '<f4').reshape(*n, 6)
ribs, whole_way = g_[..., :3].astype('f8'), (g_[..., :3]+g_[..., 3:]).astype('f8'); bh, ba = load(job['bones']); stiff = []
for i_, b_ in enumerate(bh['bodies']):
    if not (b_['name'] in ('chest', 'pelvis') or b_['name'][:2] in ('v:', 'd:')): continue
    s_ = np.array(b_['size']); v_ = np.full(8*s_+1, b_['band'], 'f4'); m_ = ba[f'map{i_}'].reshape(s_[::-1]).transpose(2, 1, 0); r_ = ba[f'bricks{i_}'].reshape(-1, 9, 9, 9).transpose(0, 3, 2, 1)
    for c_ in np.argwhere(m_ != 0): v_[tuple(slice(8*q, 8*q+9) for q in c_)] = -b_['band'] if m_[tuple(c_)] == 1 else r_[m_[tuple(c_)]-2]/127*b_['band']
    stiff.append((b_['name'] == 'chest', np.array(b_['lo']), b_['h'], b_['band'], v_))
RF = [ribs[..., k].astype('f4') for k in range(3)]
def clear(way, near, more=.0017, amounts=(0, .5, 1, 1.3, 1.6, 1.9, 2.2)): # in steps smaller than a rib # near: the places that count
    d = np.full(n, 9., 'f4'); at_ = P[near]; e = np.full(len(at_), 9., 'f4')
    for b in amounts:
        Q = at_+b*(way(b) if callable(way) else way[near]); R = Q-b*np.stack([map_coordinates(f, ((Q-low)/H).T, order=1, mode='nearest') for f in RF], -1)
        for chest_, lo_, h_, band_, v_ in stiff:
            q = ((R if chest_ else Q)-lo_)/h_; i = ((q > 0) & (q < np.array(v_.shape)-1)).all(1)
            if i.any(): v = map_coordinates(v_, q[i].T, order=1); e[i] = np.minimum(e[i], np.where(v > .97*band_, 9., v-more*(b > 1))) # more room for a deep breath: the page fits the movement to the corners of the blocks
    d[near] = e; return d
def firm(f, near_): # the best movement of an organ without change of its volume, as in breathing.js
    q = P[f < 0]; w = whole_way[f < 0]; c = q.mean(0); A = np.linalg.lstsq(q-c, w-w.mean(0), rcond=None)[0].T; A -= np.eye(3)*np.trace(A)/3; return lambda b: w.mean(0)+(P[near_]-c)@(A.T+b*np.eye(3)*np.trace(A@A)/6)
def free_of_bone(f, gap=.0016):
    for _ in range(2): f = np.maximum(f, gap-clear(firm(f, f < .001), f < .001))
    return f
mid = lambda k: np.argwhere(bone == names.index(k)).mean(0)*H+low
T = {f'T{t}': mid(f'v:{18-t}') for t in range(1, 13)}; T |= {f'L{l}': mid(f'v:{6-l}') for l in range(1, 6)}; breast = low[0]+H*np.argwhere(bone == names.index('chest'))[:, 0].max()
wide = {}; front = {}; back = {}
for j in range(n[1]):
    q = np.argwhere(room[:, j] < 0)
    if len(q) > 30: y = low[1]+H*j; wide[y] = abs(low[2]+H*q[:, 1]).max(); front[y] = low[0]+H*q[:, 0].max(); back[y] = low[0]+H*q[:, 0].min()
ys = np.array(sorted(wide)); at = lambda d, y: np.interp(y, ys, [d[k] for k in ys]); spot = lambda x, y, z: np.array([at(back, y)+x*(at(front, y)-at(back, y)), y, z*at(wide, y)]) # x: 0 back to 1 front, z: share of the half width, + to her right
ball = lambda c, r: np.linalg.norm(P-c, axis=-1)-r
def tube(points, r):
    f = np.full(n, 9., 'f4'); points = np.array(points)
    for a, b in zip(points[:-1], points[1:]): e = b-a; t = (((P-a)@e)/max(e@e, 1e-9)).clip(0, 1); f = np.minimum(f, np.linalg.norm(P-a-t[..., None]*e, axis=-1)-r)
    return f
def curve(points, k=8): # smooth line through the points
    p = np.array(points); p = np.r_[[2*p[0]-p[1]], p, [2*p[-1]-p[-2]]]; o = []
    for i in range(1, len(p)-2):
        for t in np.arange(k)/k: o.append(.5*((2*p[i])+(p[i+1]-p[i-1])*t+(2*p[i-1]-5*p[i]+4*p[i+1]-p[i+2])*t*t+(3*p[i]-p[i-1]-3*p[i+1]+p[i+2])*t**3))
    return o+[p[-2]]
def opened(r): # the free room without the narrow places between the ribs
    d = edt(room < 0)*H; core = d > r; return edt(~core)*H-r
def cone(p, q, r1, r2): # two balls and the hull between them, a little soft
    e = q-p; t = (((P-p)@e)/(e@e)).clip(0, 1); return np.linalg.norm(P-p-t[..., None]*e, axis=-1)-(r1+(r2-r1)*t)
def whole(f, keep): # the largest pieces only
    l, _ = label(f < 0); big = np.argsort(-np.bincount(l.ravel())[1:])[:keep]+1; return np.where((l > 0) & ~np.isin(l, big), .004, f)
flat = lambda f, s=1.3: gaussian_filter(f, s); margin = low[1]+H*np.argwhere((bone == names.index('chest')) & (abs(Z) > .06))[:, 1].min() # lowest rib at the side
# the border between chest and belly: two domes, the right one higher, low at the back and at the ribs
dome = T['T9'][1]+.020; R = at(wide, dome); side = 1/(1+np.exp(-Z/.012)); r2 = ((abs(Z)-.42*R)/(.62*R))**2+((X-.5*(at(front, dome)+at(back, dome)))/(.55*(at(front, dome)-at(back, dome))))**2
top = gaussian_filter(dome-.010*(1-side)-.050*1.6*np.tanh(r2/1.6)-.02/(1+np.exp((X-T['T9'][0]-.05)/.012)), 4.); gx, gz = np.gradient(top, H, axis=0), np.gradient(top, H, axis=2); border = (Y-top)/np.sqrt(1+gx**2+gz**2) # + above it
calm = gaussian_filter(opened(.012), 1.5); diaphragm = whole(gaussian_filter(smax(abs(border)-.0034, calm+.001, .003), .8), 1)
# heart: a blunt cone, the point to the left, down and to the front
axis = np.array([.42, -.50, -.76]); axis /= np.linalg.norm(axis); c = np.array([breast-.058, dome+.060, -.028]); body_ = lambda c, s: cone(c-.42*s*axis, c+.95*s*axis, .74*s, .30*s)
while border[body_(c, .052) < 0].min() > -.010: c[1] -= .002 # it rests on the diaphragm
print('heart: middle above the dome, mm', round(1000*(c[1]-dome)))
heart = flat(fit(lambda s: np.maximum.reduce([smax(body_(c, s), room+.001), .0036-border]), VOLUME['heart'], .03, .09, H))
v = heart < 0; print('heart: share left of the middle', round(float((v & (Z < 0)).sum()/v.sum()), 2))
notch = np.linalg.norm((P-np.array([breast-.012, c[1]-.006, -.030]))/np.array([.055, .042, .036]), axis=-1)-1
air = clear(whole_way, hull, .0008); wall_room = np.maximum(np.maximum(signed(hull, H)+.001, .0012-air), .0032-edt(mus < 0)*H); core = edt(wall_room < 0)*H > .007; inner = gaussian_filter(edt(~core)*H-.007, .8)
lungs = smax(smax(np.maximum(inner, .0036-border), .004-heart, .002), smax(.009-abs(Z+.003), -.03*notch, .006), .010); lungs = np.maximum(lungs, Y-T['T1'][1]+.004)
fx, fy = at(front, dome), dome-.034; steep = (T['T4'][1]+.004-fy)/(fx-T['T4'][0]-.01); slant = (Y-T['T4'][1]-.004)+steep*(X-T['T4'][0]-.01) # the long fissure: high at the back, low at the front
level = np.where((Z > 0) & (slant > 0), abs(Y-T['T7'][1]-.004), 9.); lungs = whole(np.maximum(gaussian_filter(lungs, .8), .0011-air), 2); lungs = lungs+.0034*np.exp(-(np.minimum(abs(slant)/np.hypot(1, steep), level+.0015)/.0042)**2) # grooves, not cuts, so that nobody sees through them
kidneys = []
for s, y in ((1, -.012), (-1, .004)):
    m = np.array([at(back, T['L1'][1])+.040, .5*(T['L1'][1]+T['L2'][1])+y, s*.060]); q = P-m; lean = q[..., 2]*s-(-.16)*q[..., 1]*1.; bean = np.sqrt((q[..., 0]/.022)**2+(q[..., 1]/.055)**2+(lean/.029)**2); hollow = np.linalg.norm((q-np.array([.004, 0, -s*.034]))/np.array([1, 1.3, 1]), axis=-1)-.014; kidneys.append(lambda k, bean=bean, hollow=hollow: np.maximum.reduce([smax((bean-1-k)*.024, -hollow), room, .003-border*-1]))
kidneys = flat(fit(lambda k: np.minimum(kidneys[0](k), kidneys[1](k)), VOLUME['kidneys'], -.4, .6, H))
# liver: below the right dome, a wedge that gets thin to the left; its lower edge goes up to the left
liver = flat(fit(lambda s: np.maximum.reduce([smax(smax(room+.001, border+.0036), ((T['T12'][1]-s+.62*np.maximum(0, .70*R-Z)-.25*(X-at(back, dome)-.08))-Y)*.82, .008), .8*(-Z-.80*R), .003-kidneys]), VOLUME['liver'], -.04, T['T12'][1]-margin+.012, H)) # not lower than a finger below the ribs, also when it is too small then
print('liver: lower edge', round(1000*(low[1]+H*np.argwhere(liver < 0)[:, 1].min()-margin)), 'mm above the lowest rib')
stomach = curve([spot(.42, T['T11'][1]+.008, -.52), spot(.46, T['T12'][1], -.56), spot(.54, T['L1'][1]+.002, -.42), spot(.60, T['L1'][1]-.014, -.10), spot(.55, T['L1'][1]-.002, .14)], 5); m = len(stomach)
def bag(s):
    f = np.full(n, 9., 'f4')
    for i, p in enumerate(stomach): f = np.minimum(f, ball(p, s*np.interp(i/(m-1), [0, .35, .7, 1], [1, 1, .72, .42])))
    return np.maximum.reduce([smax(f, room+.001), border+.0036, .003-liver, .003-kidneys])
stomach = flat(fit(bag, VOLUME['stomach'], .01, .07, H))
colon = curve([spot(.66, T['L5'][1]-.012, .60), spot(.66, T['L4'][1], .72), spot(.64, T['L3'][1]+.012, .74), spot(.84, T['L2'][1]-.012, .52), spot(.94, T['L3'][1]+.010, .0), spot(.84, T['L2'][1]+.000, -.5), spot(.60, T['L2'][1]+.012, -.76), spot(.60, T['L3'][1], -.78), spot(.62, T['L5'][1], -.70), spot(.66, T['L5'][1]-.036, -.34), spot(.5, T['L5'][1]-.052, .1), spot(.22, T['L5'][1]-.062, .0), spot(.15, T['L5'][1]-.09, .0)], 6)
beads = np.cumsum([0]+[np.linalg.norm(np.array(b)-a) for a, b in zip(colon[:-1], colon[1:])]); near = cKDTree(np.array(colon)).query(P.reshape(-1, 3))[1].reshape(n); fold = .002*np.cos(2*np.pi*beads[near]/.028); line = tube(colon, 0)
largebowel = gaussian_filter(fit(lambda s: np.maximum.reduce([smax(line-s-fold, room+.001), .003-liver, .003-stomach, .003-kidneys]), VOLUME['largebowel'], .008, .03, H), .6); largebowel = whole(largebowel, 1) # no loose end behind the tail bone
# small bowel: one tube with uneven coils, inside the frame of the large bowel and down to the room of the pelvis
def moved(kind, steps): # the distance to these bones, also after a small way back and down (+) or up (-), in cells: what a trunk bend does to the bowel
    d = edt(~np.isin(bone, [i for i, k in enumerate(names) if k.startswith(kind)]))*H; o = [d]
    for i, j in steps: q = np.pad(d, ((i, 0), (max(j, 0), max(-j, 0)), (0, 0)), mode='edge'); o.append(q[:n[0], max(-j, 0):max(-j, 0)+n[1]])
    return np.minimum.reduce(o)
rim = np.minimum(moved('pelvis', ((2, 0), (4, 1), (6, 1))), moved(('v:', 'd:'), ((2, -2), (4, -3))))
taken = np.minimum.reduce([liver, stomach, kidneys, largebowel]); spine = np.interp(Y, [T[f'L{l}'][1] for l in range(5, 0, -1)], [T[f'L{l}'][0] for l in range(5, 0, -1)]); hollow_ = (room < 0) & (X > np.where(Y > T['L5'][1]-.02, spine+.021, -.053)) & (taken > .002) & (rim > .0035); l_, _ = label(hollow_); hollow_ = l_ == np.bincount(l_.ravel())[1:].argmax()+1
def coils(seed=5, step=.008, apart=.0245, bend=.0148, keep=.0115, length=2.15):
    """The small bowel as one long flexible tube in its room: it starts as rows, takes uneven bends from a smooth random field and then finds room: each part keeps its distance to the others and to the wall."""
    rnd = np.random.default_rng(seed); away = edt(hollow_)*H; pull = np.stack(np.gradient(gaussian_filter(away-edt(~hollow_)*H, 1.), H), -1); deep = gaussian_filter(away, .5)-edt(~hollow_)*H
    at_ = lambda f, p: map_coordinates(f, ((p-low)/H).T, order=1, mode='nearest')
    top_, end_ = T['L3'][1]-.010, T['L5'][1]-.098; good = np.argwhere(deep > keep)*H+low; good = good[(good[:, 1] < top_+.02)]
    # a start: places of the room, sorted along rows that lean and change their height
    path = []; rows = 9
    for i in range(rows):
        y = top_+(end_-top_)*i/(rows-1); q = good[abs(good[:, 1]-y) < .012]
        if len(q) < 20: continue
        a, b = q[:, 2].min(), q[:, 2].max()
        for u in np.linspace(0, 1, 9)[::1 if i % 2 else -1]:
            w = q[np.argsort(abs(q[:, 2]-(a+(b-a)*u)))[:60]]; path.append(w[rnd.integers(len(w))])
    path = np.array(path); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; m = int(length/step); p = np.stack([np.interp(np.linspace(0, s[-1], m), s, path[:, k]) for k in range(3)], -1)
    noise = [np.stack([gaussian_filter(rnd.standard_normal(hollow_.shape), r) for _ in range(3)], -1) for r in (7,)]; noise = noise[0]/noise[0].std(); i_ = np.arange(m)
    for t in range(1400):
        heat = max(0., 1-t/900); p = p+heat*.0012*np.stack([at_(noise[..., k], p+.03*np.sin(t/150+k)) for k in range(3)], -1)
        for _ in range(3):
            e = p[1:]-p[:-1]; l = np.linalg.norm(e, axis=1)[:, None]+1e-9; c = .5*(1-step/l)*e; p[:-1] += c; p[1:] -= c
            e = p[2:]-p[:-2]; l = np.linalg.norm(e, axis=1)[:, None]+1e-9; c = .25*np.minimum(0, 1-bend/l)*e; p[:-2] += c; p[2:] -= c
        pair = cKDTree(p).query_pairs(apart, output_type='ndarray'); pair = pair[pair[:, 1]-pair[:, 0] > 4]
        if len(pair):
            e = p[pair[:, 1]]-p[pair[:, 0]]; l = np.linalg.norm(e, axis=1)[:, None]+1e-9; c = .3*(1-apart/l)*e; move = np.zeros_like(p); np.add.at(move, pair[:, 0], c); np.add.at(move, pair[:, 1], -c); many = np.bincount(pair.ravel(), minlength=m)[:, None]; p += move/np.maximum(1, many*.5)
        d = at_(deep, p); g = np.stack([at_(pull[..., k], p) for k in range(3)], -1); g /= np.linalg.norm(g, axis=1)[:, None]+1e-9; p += (np.maximum(0, keep-d)*.6)[:, None]*g+(np.maximum(0, p[:, 1]-top_-.005)*-.3)[:, None]*np.array([0, 1, 0])
    pair = cKDTree(p).query_pairs(.03, output_type='ndarray'); pair = pair[pair[:, 1]-pair[:, 0] > 5]; near = np.full(m, 9.); l = np.linalg.norm(p[pair[:, 1]]-p[pair[:, 0]], axis=1); np.minimum.at(near, pair[:, 0], l); np.minimum.at(near, pair[:, 1], l)
    print('coils: nearest other coil, mm', np.round(1000*np.percentile(near[near < 9], [0, 5, 50]), 1), 'to the wall', np.round(1000*np.percentile(at_(deep, p), [0, 5, 50]), 1), 'step', np.round(1000*np.percentile(np.linalg.norm(np.diff(p, axis=0), axis=1), [0, 50, 100]), 1)); return p
strand = coils(); way = np.cumsum(np.r_[0, np.linalg.norm(np.diff(strand, axis=0), axis=1)]); line = tube(strand, 0); wall_ = np.full(n, -9., 'f4'); close = np.argwhere(line < .022)
for part_ in np.array_split(close, 40): # half way to the next coil the tube has its wall, so that the coils stay apart
    d = np.linalg.norm((low+H*part_)[:, None]-strand[None], axis=-1); a = d.argmin(1); other = np.where(abs(way[None]-way[a][:, None]) > .045, d, 9.).min(1); wall_[tuple(part_.T)] = .0017-.5*(other-d.min(1))
smallbowel = fit(lambda s: np.maximum.reduce([smax(line-s, room+.001, .002), wall_, .003-largebowel, .003-liver, .003-stomach, .003-kidneys, .003-rim]), VOLUME['smallbowel'], .004, .024, H); l_, _ = label(smallbowel < 0); v_ = np.bincount(l_.ravel())*H**3*1e6; print('small bowel: pieces, ml', np.round(np.sort(v_[1:])[::-1][:8])); core = edt(smallbowel < 0)*H > .004; smallbowel = np.maximum(smallbowel, edt(~core)*H-.0055) # no thin crumbs
smallbowel = whole(gaussian_filter(smallbowel, .4), max(1, int((v_[1:] > 12).sum())))
for k, f in dict(diaphragm=diaphragm, lungs=lungs, heart=heart, liver=liver, stomach=stomach, kidneys=kidneys, smallbowel=smallbowel, largebowel=largebowel).items(): out.append((k, f, low, H, False))
for i_, (k_, f_, *r_) in enumerate(out):
    out[i_] = (k_, np.maximum(f_, .0008-air) if k_ in ('lungs', 'diaphragm') else free_of_bone(f_, dict(kidneys=.0028, largebowel=.0034, smallbowel=.0040).get(k_, .0016)), *r_) # these lie at bones that move against them when the trunk bends
# ---- head: the room in the skull, without the holes in its floor
if job.get('skull'):
    h, a = load(job['skull']); b = h['bodies'][0]; s = np.array(b['size']); g = np.full(8*s+1, b['band'], 'f4'); m = a['map0'].reshape(s[::-1]).transpose(2, 1, 0); br = a['bricks0'].reshape(-1, 9, 9, 9).transpose(0, 3, 2, 1)
    for c in np.argwhere(m != 0): i = m[tuple(c)]; g[tuple(slice(8*v, 8*v+9) for v in c)] = -b['band'] if i == 1 else br[i-2]/127*b['band']
    g = g[::2, ::2, ::2]; hh = 2*b['h']; free = g > 0; d = edt(free)*hh; lo = np.array(b['lo']); solid = np.argwhere(~free); top = solid[:, 1].max(); c = np.round(solid[solid[:, 1] > top-40].mean(0)).astype(int); c[1] = top-35
    part, _ = label(d > .024); assert part[tuple(c)], 'the middle of the skull is not free'; core = part == part[tuple(c)]; near = edt(~core)*hh; brain = np.maximum(near-.0235, .005-d); mid = solid[solid[:, 1] > top-30][:, 2].mean(); q = np.stack(np.meshgrid(*[np.arange(v) for v in g.shape], indexing='ij'), -1)*hh; z = q[..., 2]-mid*hh; y = q[..., 1]-c[1]*hh; x = q[..., 0]-c[0]*hh
    # our own form of a brain inside that room, so that the room of the eyes and the nose stays empty: two halves, the lobes at the sides, the small brain at the back and the stem
    egg = lambda m, r: (np.sqrt(sum(((v-w)/k)**2 for v, w, k in zip((x, y, z), m, r)))-1)*min(r); e_ = np.argwhere(brain < 0)*hh-c*hh; back__, front__, top__ = e_[:, 0].min(), e_[:, 0].max(), e_[:, 1].max(); half = abs(e_[:, 2]-(mid-c[2])*hh).max(); long = front__-back__; m_ = .5*(front__+back__); print('room of the brain mm', np.round(1000*np.array([back__, front__, top__, half])))
    side_ = abs(z); lobes = (np.sqrt(((x-m_-.012)/(.30*long))**2+((y-top__+.086)/.023)**2+((side_-.60*half)/(.36*half))**2)-1)*.024; main = smax(egg((m_, top__-.058, 0), (.53*long, .062, 1.04*half)), (top__-.080+.30*np.maximum(0, x-m_-.005))-y, .008)
    small = (np.sqrt(((x-back__-.045)/.036)**2+((y-top__+.112)/.026)**2+(z/.052)**2)-1)*.026; stem = np.maximum(np.hypot(x-m_+.012-.25*(y-top__+.10), z)-.012, np.maximum(top__-.155-y, y-top__+.07))
    # the room of the skull: above such a place there is the roof of the skull and no other bone (above the eye and the nose there are two)
    from scipy.ndimage import binary_opening
    bone_ = ~free; up_ = bone_[:, ::-1]; starts = np.zeros(up_.shape, 'i4'); starts[:, 1:] = up_[:, 1:] & ~up_[:, :-1]; starts[:, 0] = up_[:, 0]; over = np.cumsum(starts, 1)[:, ::-1]; ball_ = np.linalg.norm(np.stack(np.meshgrid(*[np.arange(-3, 4)]*3, indexing='ij'), -1), axis=-1) < 3.2
    cave = binary_opening(free & (over == 1), ball_); part, _ = label(cave); cave = part == part[tuple(c)]; below = np.maximum(signed(cave, hh)+.003, -.02-0*x)
    form = smin(smin(smin(main, lobes, .004), small, .002), stem, .003); before = np.maximum(form, brain) < 0; brain = np.maximum(np.maximum(form, brain), np.where(stem < .004, -9., below)); now_ = brain < 0
    print('brain outside the room of the skull: before', round(100*float((before & ~cave).sum()/before.sum()), 1), '%, now', round(100*float((now_ & ~cave).sum()/now_.sum()), 1), '% (the stem goes out below)')
    centre = c.copy(); ends = np.argwhere(brain < 0)*hh; print('brain box mm', np.round(1000*(ends.max(0)-ends.min(0))), 'touches the edge', bool((brain[0] < 0).any() or (brain[:, 0] < 0).any()))
    brain = np.maximum(brain, np.minimum(.0026-abs(z), top__-.045-y)); tent = y-top__+.085+.12*(x-back__); brain = np.maximum(brain, np.minimum(.002-abs(tent), back__+.065-x)); brain = gaussian_filter(brain, .8); out.append(('brain', brain, lo, hh, True))
# ---- file: as ana-body-muscles.bin, but not mirrored
vh, va = load(job['out']); node = va['node'].reshape(-1, 3); limb = np.isin(va['bone'], [i for i, k in enumerate(vh['volume']['bones']) if not (k in ('pelvis', 'chest') or k.startswith('v:'))]); held = np.where(limb, vh['volume']['bones'].index('chest'), va['bone']).reshape(-1, 4) # an arm or a thigh does not take an organ along
tree = cKDTree(node); corner, cells, kept, table, share, bones = [], [], [], [], [], []
for name, f, lo, h, head in out:
    f = np.pad(f, [(0, (-(v-1)) % 8) for v in f.shape], constant_values=9.).clip(-BAND, BAND); seen = {}; first = len(kept); ml = (f < 0).sum()*h**3*1e6
    for c in np.ndindex(*[(v-1)//8 for v in f.shape]):
        b = f[tuple(slice(8*v, 8*v+9) for v in c)]
        if b.min() >= 0 or b.max() < 0: continue
        cell = []
        for k in range(8):
            key = (c[0]+(k & 1), c[1]+(k >> 1 & 1), c[2]+(k >> 2))
            if key not in seen: seen[key] = len(corner); p = lo+8*h*np.array(key); corner.append(p); bones.append([255, 0, 0, 0] if head else held[(i := tree.query(p)[1])]); share.append([1, 0, 0, 0] if head else va['share'].reshape(-1, 4)[i])
            cell.append(seen[key])
        cells.append(cell); kept.append(np.round(b/BAND*127).astype('i1').transpose(2, 1, 0).ravel())
    table.append(dict(name=name, kind='organ', first=first, count=len(kept)-first, litres=round(ml/1000, 3))); print(f'{name:12s} {ml:6.0f} ml, wanted {VOLUME[name]}, bricks {len(kept)-first}')
arrays = dict(corner=np.array(corner, '<f4').ravel(), bone=np.array(bones, 'u1').ravel(), share=np.round(255*np.array(share)).astype('u1').ravel(), cell=np.array(cells, '<u4').ravel(), bricks=np.concatenate(kept))
T = {'<f4': 'Float32Array', '<u4': 'Uint32Array', '|u1': 'Uint8Array', '|i1': 'Int8Array'}; index, blob = {}, b''
for k, v in arrays.items(): index[k] = [len(blob), int(v.size), T[v.dtype.str]]; blob += v.tobytes(); blob += b'\0'*(-len(blob) % 8)
text = json.dumps(dict(bodies=[], muscles=dict(h=H, band=BAND, single=True, bones=vh['volume']['bones'], groups=table), arrays=index)).encode(); text += b' '*(-len(text) % 8); open(sys.argv[2], 'wb').write(gzip.compress(b'LGS1'+struct.pack('<I', len(text))+text+blob, 9))
if len(sys.argv) > 3:
    from PIL import Image
    col = dict(lungs=(222, 168, 168), heart=(170, 74, 70), liver=(146, 84, 68), stomach=(224, 176, 140), smallbowel=(236, 196, 168), largebowel=(204, 150, 120), brain=(226, 200, 190), kidneys=(150, 74, 66), diaphragm=(190, 110, 100)); T_ = []
    fs = [o for o in out if o[0] not in ('brain', 'diaphragm')]; near = np.min([o[1] for o in fs], 0); who = np.argmin([o[1] for o in fs], 0)
    for ax, back_ in ((0, 1), (0, 0), (2, 1), (2, 0)): # front, back, her right side, her left side
        F = np.flip(near, ax) if back_ else near; W = np.flip(who, ax) if back_ else who; B = np.flip(bone, ax) if back_ else bone; hit = F < 0; first = hit.argmax(ax); any_ = hit.any(ax); d = np.where(any_, first, 0).astype('f4'); g0, g1 = np.gradient(gaussian_filter(np.where(any_, d, d.max()), .7)); lit = (1/np.sqrt(1+g0**2+g1**2)*.75+.25*(1/(1+np.exp((g0 if ax == 2 else g1)))))[..., None]
        w = np.take_along_axis(W, np.expand_dims(first, ax), ax).squeeze(ax); im = np.array([col[o[0]] for o in fs])[w]*lit; im[~any_] = 238; b = (B >= 0).any(ax) & ~any_; im[b] = (206, 204, 196)
        im = im.clip(0, 255).astype('u1'); im = im[::-1] if ax == 0 else im.transpose(1, 0, 2)[::-1]; im = im[:, ::-1] if (ax == 0 and back_ == 1) else im; T_.append(np.pad(im, [(0, 200-im.shape[0]), (0, 140-im.shape[1] if im.shape[1] < 140 else 0), (0, 0)], constant_values=255))
    Image.fromarray(np.concatenate(T_, 1)).resize((3*sum(i.shape[1] for i in T_), 600), 1).save(sys.argv[3])
