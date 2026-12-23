"""Brain, lungs, heart, liver, stomach and bowel as simple closed volumes: python3 scripts/layers/organs.py <body.json> <out.bin> [cut.png]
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
VOLUME = dict(brain=1250, lungs=2600, heart=560, liver=1400, stomach=350, smallbowel=850, largebowel=650)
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
hull &= skin < -.012; room = np.maximum(signed(hull, H), .0045-edt(~solid)*H); room = gaussian_filter(room, 1.2) # below 0: free room, with 3 mm to the walls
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
dome = T['T9'][1]+.006; R = at(wide, dome); side = np.where(Z > 0, 1, 0); r2 = ((abs(Z)-.45*R)/(.6*R))**2+((X-.5*(at(front, dome)+at(back, dome)))/(.55*(at(front, dome)-at(back, dome))))**2
diaphragm = dome-.010*(1-side)-.055*np.minimum(r2, 1.6)-.02*(1/(1+np.exp((X-T['T9'][0]-.05)/.012))) # height: two domes, the right one higher, low at the back
c = np.array([breast-.062, dome+.036, -.022]); axis = np.array([.45, -.52, -.72]); axis /= np.linalg.norm(axis); q = P-c; along = q@axis; across = np.sqrt(np.maximum((q*q).sum(-1)-along**2, 0))
heart = fit(lambda s: smax(np.sqrt((along/1.32)**2+(across*(1+2.2*along))**2)-s, room+.001), VOLUME['heart'], .02, .09, H)
lungs = fit(lambda s: np.maximum.reduce([smax(room+s, diaphragm+.004-Y), .004-heart, .017-abs(Z+.003), Y-T['T1'][1]+.004]), VOLUME['lungs'], .03, 0, H)
stomach = curve([spot(.42, T['T11'][1]+.012, -.50), spot(.46, T['T12'][1], -.54), spot(.52, T['L1'][1]+.002, -.36), spot(.54, T['L1'][1]-.010, -.05), spot(.48, T['L1'][1]+.004, .14)], 5); m = len(stomach)
def bag(s):
    f = np.full(n, 9., 'f4')
    for i, p in enumerate(stomach): f = np.minimum(f, ball(p, s*np.interp(i/(m-1), [0, .35, .7, 1], [1, 1, .72, .42])))
    return np.maximum.reduce([smax(f, room+.001), Y-diaphragm+.004])
stomach = gaussian_filter(fit(bag, VOLUME['stomach'], .01, .07, H), 1.)
liver = fit(lambda s: np.maximum.reduce([smax(smax(room+.001, Y-diaphragm+.004), (T['L1'][1]+.05-s-Y)+.45*(np.maximum(0, .45*R-Z))), -Z-.72*R, .004-stomach]), VOLUME['liver'], -.03, .16, H)
colon = curve([spot(.62, T['L5'][1]-.006, .62), spot(.55, T['L4'][1], .74), spot(.45, T['L2'][1]+.004, .76), spot(.72, T['L2'][1]+.002, .45), spot(.88, T['L3'][1]+.006, .0), spot(.72, T['L2'][1]+.016, -.5), spot(.42, T['L1'][1]+.004, -.8), spot(.45, T['L3'][1], -.8), spot(.5, T['L5'][1], -.7), spot(.62, T['L5'][1]-.034, -.3), spot(.5, T['L5'][1]-.05, .1), spot(.22, T['L5'][1]-.062, .0), spot(.15, T['L5'][1]-.09, .0)], 6)
beads = np.cumsum([0]+[np.linalg.norm(np.array(b)-a) for a, b in zip(colon[:-1], colon[1:])]); line = tube(colon, 0); near = cKDTree(np.array(colon)).query(P.reshape(-1, 3))[1].reshape(n); fold = .0022*np.cos(2*np.pi*beads[near]/.03)
largebowel = gaussian_filter(fit(lambda s: np.maximum.reduce([smax(line-s-fold, room+.001), .003-liver, .003-stomach]), VOLUME['largebowel'], .008, .04, H), .7)
loops = []; top, bottom = T['L2'][1]-.018, T['L5'][1]-.055; rows = 8
for layer, x in enumerate((.42, .72)):
    for i in range(rows): y = top+(bottom-top)*i/(rows-1); z = [.5, .17, -.17, -.5]; loops += [spot(x+.05*(-1)**k, y+.006*(-1)**k, v) for k, v in enumerate(z if (i+layer) % 2 else z[::-1])]
line = tube(curve(loops, 4), 0); smallbowel = fit(lambda s: np.maximum.reduce([smax(line-s, room+.001), .003-largebowel, .003-liver, .003-stomach]), VOLUME['smallbowel'], .004, .03, H)
for k, f in dict(lungs=lungs, heart=heart, liver=liver, stomach=stomach, smallbowel=smallbowel, largebowel=largebowel).items(): out.append((k, f, low, H, False))
# ---- head: the room in the skull, without the holes in its floor
if job.get('skull'):
    h, a = load(job['skull']); b = h['bodies'][0]; s = np.array(b['size']); g = np.full(8*s+1, b['band'], 'f4'); m = a['map0'].reshape(s[::-1]).transpose(2, 1, 0); br = a['bricks0'].reshape(-1, 9, 9, 9).transpose(0, 3, 2, 1)
    for c in np.argwhere(m != 0): i = m[tuple(c)]; g[tuple(slice(8*v, 8*v+9) for v in c)] = -b['band'] if i == 1 else br[i-2]/127*b['band']
    g = g[::2, ::2, ::2]; hh = 2*b['h']; free = g > 0; d = edt(free)*hh; lo = np.array(b['lo']); solid = np.argwhere(~free); top = solid[:, 1].max(); c = np.round(solid[solid[:, 1] > top-40].mean(0)).astype(int); c[1] = top-35
    part, _ = label(d > .024); assert part[tuple(c)], 'the middle of the skull is not free'; core = part == part[tuple(c)]; near = edt(~core)*hh; brain = fit(lambda s: np.maximum(near-.0235, .008+s-d), VOLUME['brain'], -.007, .012, hh, -1); mid = solid[solid[:, 1] > top-30][:, 2].mean(); q = np.stack(np.meshgrid(*[np.arange(v) for v in g.shape], indexing='ij'), -1)*hh; z = q[..., 2]-mid*hh; y = q[..., 1]-c[1]*hh; x = q[..., 0]-c[0]*hh
    centre = c.copy(); ends = np.argwhere(brain < 0)*hh; print('brain box mm', np.round(1000*(ends.max(0)-ends.min(0))), 'touches the edge', bool((brain[0] < 0).any() or (brain[:, 0] < 0).any()))
    brain = np.maximum(brain, np.minimum(.0032-abs(z), y+.030)); tent = y+.052+.25*x; brain = np.maximum(brain, np.minimum(.003-abs(tent), x+.008)); brain = gaussian_filter(brain, .8); out.append(('brain', brain, lo, hh, True))
# ---- file: as ana-body-muscles.bin, but not mirrored
vh, va = load(job['out']); node = va['node'].reshape(-1, 3); tree = cKDTree(node); corner, cells, kept, table, share, bones = [], [], [], [], [], []
for name, f, lo, h, head in out:
    f = np.pad(f, [(0, (-(v-1)) % 8) for v in f.shape], constant_values=9.).clip(-BAND, BAND); seen = {}; first = len(kept); ml = (f < 0).sum()*h**3*1e6
    for c in np.ndindex(*[(v-1)//8 for v in f.shape]):
        b = f[tuple(slice(8*v, 8*v+9) for v in c)]
        if b.min() >= 0 or b.max() < 0: continue
        cell = []
        for k in range(8):
            key = (c[0]+(k & 1), c[1]+(k >> 1 & 1), c[2]+(k >> 2))
            if key not in seen: seen[key] = len(corner); p = lo+8*h*np.array(key); corner.append(p); bones.append([255, 0, 0, 0] if head else va['bone'].reshape(-1, 4)[(i := tree.query(p)[1])]); share.append([1, 0, 0, 0] if head else va['share'].reshape(-1, 4)[i])
            cell.append(seen[key])
        cells.append(cell); kept.append(np.round(b/BAND*127).astype('i1').transpose(2, 1, 0).ravel())
    table.append(dict(name=name, kind='organ', first=first, count=len(kept)-first, litres=round(ml/1000, 3))); print(f'{name:12s} {ml:6.0f} ml, wanted {VOLUME[name]}, bricks {len(kept)-first}')
arrays = dict(corner=np.array(corner, '<f4').ravel(), bone=np.array(bones, 'u1').ravel(), share=np.round(255*np.array(share)).astype('u1').ravel(), cell=np.array(cells, '<u4').ravel(), bricks=np.concatenate(kept))
T = {'<f4': 'Float32Array', '<u4': 'Uint32Array', '|u1': 'Uint8Array', '|i1': 'Int8Array'}; index, blob = {}, b''
for k, v in arrays.items(): index[k] = [len(blob), int(v.size), T[v.dtype.str]]; blob += v.tobytes(); blob += b'\0'*(-len(blob) % 8)
text = json.dumps(dict(bodies=[], muscles=dict(h=H, band=BAND, single=True, bones=vh['volume']['bones'], groups=table), arrays=index)).encode(); text += b' '*(-len(text) % 8); open(sys.argv[2], 'wb').write(gzip.compress(b'LGS1'+struct.pack('<I', len(text))+text+blob, 9))
if len(sys.argv) > 3:
    from PIL import Image
    col = dict(lungs=(214, 160, 160), heart=(160, 70, 70), liver=(140, 80, 66), stomach=(224, 176, 140), smallbowel=(232, 190, 160), largebowel=(204, 150, 120), brain=(226, 200, 190)); tiles = []
    for ax, w in ((0, .5), (0, .72), (2, .5), (2, .7), (1, .3), (1, .72)):
        i = int(n[ax]*w); cut = lambda f: np.take(f, i, ax); im = np.full((*cut(room).shape, 3), 245, 'u1'); im[cut(skin) < 0] = (240, 224, 186); im[cut(mus) >= 0] = (190, 110, 100); im[cut(room) < 0] = (232, 232, 214); im[cut(bone) >= 0] = (120, 116, 104)
        for name, f, *_ in out:
            if name != 'brain': im[cut(f) < 0] = col[name]
        im = im[::-1] if ax == 0 else im.transpose(1, 0, 2)[::-1] if ax == 2 else im; tiles.append(np.pad(im, [(0, 200-im.shape[0]), (0, 200-im.shape[1]), (0, 0)], constant_values=255))
    if any(o[0] == 'brain' for o in out):
        f = brain
        for ax in (0, 2): im = np.full((*np.take(f, 0, ax).shape, 3), 245, 'u1'); j = centre[ax]+(3 if ax == 2 else 0); im[np.take(g, j, ax) < 0] = (120, 116, 104); im[np.take(f, j, ax) < 0] = col['brain']; im = im[::-1] if ax == 0 else im.transpose(1, 0, 2)[::-1]; tiles.append(np.pad(im, [(0, 200-im.shape[0]), (0, 200-im.shape[1]), (0, 0)], constant_values=255))
    Image.fromarray(np.concatenate([np.concatenate(tiles[:4], 1), np.concatenate(tiles[4:8]+[np.full((200, 200, 3), 255, 'u1')]*(8-len(tiles)), 1)])).resize((1600, 800), 0).save(sys.argv[3])
