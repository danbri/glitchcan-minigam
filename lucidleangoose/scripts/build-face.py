"""Build the faces of the twelve persons. See docs/people-body/faces.md.
Run from lucidleangoose: python3 scripts/build-face.py <folder of the ICT-FaceKit FaceXModel> <heads.json from scripts/face-heads.mjs> [skin]
Source: ICT-FaceKit (light), MIT licence, (c) 2020 USC Institute for Creative Technologies. The mean head, its first 40 shape modes, no expression shape.
Output in docs/studies/faces: face.bin (points, triangles, layer response of each muscle), <person>.bin (points of one person), skin.jpg and lines.jpg.
"""
import json, struct, sys, zlib
from pathlib import Path
import numpy as np
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
sys.path.insert(0, str(Path(__file__).parent))
from face_layer import Face, step, g
OUT = Path('docs/studies/faces')
# Largest movement of the skin at full drive with no other muscle, mm: the forces are set from these. Sources and choices: faces.md.
AIM = dict(frontalisInner=8, frontalisOuter=9, corrugator=6.5, procerus=4.5, oculiOrbital=6, zygomaticusMajor=15, zygomaticusMinor=7, levatorLabii=8, levatorAlaeque=5.5, levatorAnguli=9, nasalis=2,
           risorius=9, buccinator=8, orisOuter=11, orisInner=4, depressorAnguli=8, depressorLabii=8, mentalis=9, platysma=9, masseter=2.5, temporalis=1.2)
# Shape of each person: the first three modes by hand (size and sex, length and depth, fullness), the others at random with a fixed seed. No person is fitted to a picture.
SHAPE = dict(Ana=(.8, .3, .3), Anya=(1.2, -.2, .8), Nell=(.4, 1., -1.3), Jules=(.5, .2, .3), Ruth=(.3, 1.2, -1.), Alma=(.8, .6, -.7),
             Eli=(0, -.3, -.4), Leon=(-.6, -.4, .2), Omar=(-1.1, -.2, -.7), Robin=(-1.2, -.5, .8), Ian=(-.7, -1.3, 1.1), Finn=(-.6, -.3, .6))
SIZE = dict(F=1.08, M=1.0)

# Points of the skin that the checks measure (left side), cm in the frame of the source.
MARKS = dict(browIn=(1.5, 5.7, 10.7), browMid=(3.1, 6.0, 10.3), browOut=(4.8, 5.7, 9.2), cheek=(4.2, .2, 9.4), ala=(1.55, -.3, 10.9), nose=(0, .1, 13), corner=(2.53, -3.52, 10.19), lipUp=(1.1, -2.75, 11.5), lipUpMid=(0, -2.8, 11.9), lipLow=(1.1, -4.0, 11.3), lipLowMid=(0, -4.0, 11.6), chin=(0, -6.5, 11.2), chinTop=(0, -5.3, 11.1), jawSide=(5.4, -5.0, 5.0), temple=(5.9, 4.6, 6.8))

def points(f): return np.array([l.split()[1:4] for l in open(f) if l.startswith('v ')], float)
def load(folder):
    cache = Path(folder)/'pack.npz'
    if cache.exists(): return dict(np.load(cache))
    n = points(Path(folder)/'generic_neutral_mesh.obj'); F, FT, vt = [], [], []
    for l in open(Path(folder)/'generic_neutral_mesh.obj'):
        if l.startswith('f '):
            q = [tuple(map(int, t.split('/')[:2])) for t in l.split()[1:]]; q = (q+[(0, 0)])[:4]; F.append([a-1 for a, _ in q]); FT.append([b-1 for _, b in q])
        elif l.startswith('vt '): vt.append(l.split()[1:3])
    z = dict(neutral=n, identity=np.array([points(Path(folder)/f'identity{i:03d}.obj')-n for i in range(40)], 'f4'), jawOpen=points(Path(folder)/'jawOpen.obj')-n, F=np.array(F), FT=np.array(FT), vt=np.array(vt, float)); np.savez(cache, **z); return z

def share(z):
    """Share of the turn of the jaw that each point of the mouth follows, read from the jaw-open shape of the source."""
    p, d = z['neutral'], z['jawOpen']; X = p-[0, .7, 2.7]
    def turn(t): s, c = np.sin(t), np.cos(t); return X@np.array([[1, 0, 0], [0, c, -s], [0, s, c]]).T-X
    t = min(np.linspace(.05, .6, 200), key=lambda t: np.linalg.norm(turn(t)[17039:21451]-d[17039:21451], axis=1)[p[17039:21451, 1] < -4].sum()); D = turn(t); return np.clip((D*d).sum(1)/np.maximum((D*D).sum(1), 1e-9), 0, 1), t

def lining(f, own, U):
    """The inside of the lips and cheeks goes with the skin in front of it, so that it does not come through."""
    x = f.x; bag = np.arange(11248, 13294); o = U.copy()
    for low in (0, 1):
        b = bag[(own[bag] > .5) == low]; k = np.where((own[:9409] > .5) == low)[0]; k = k[(x[k, 2] > 5) & (x[k, 1] < 0)]; d, j = cKDTree(x[k]).query(x[b], k=8); w = np.exp(-(d-d[:, :1])/.25); w /= w.sum(1)[:, None]; near = 1-step(.9, 2.2, d[:, 0]); v = np.einsum('ij,ijkl->ikl', w, U[k][j]); o[b] = v*near[:, None, None]
    return o

def tris(F, FT=None):
    q = F[:, 3] >= 0; T = np.r_[F[:, :3], F[q][:, [0, 2, 3]]]
    return T if FT is None else (T, np.r_[FT[:, :3], FT[q][:, [0, 2, 3]]])

class Pack:
    """A list of named arrays: JSON head, then the raw data on 4-byte steps."""
    def __init__(s): s.head, s.data, s.at = {}, [], 0
    def put(s, k, a, scale=None):
        a = np.ascontiguousarray(a); b = a.tobytes(); s.head[k] = dict(t=a.dtype.str[1:], n=int(a.size), at=s.at, **({'k': scale} if scale else {})); b += b'\0'*(-len(b) % 4); s.data.append(b); s.at += len(b)
    def write(s, path, **more):
        h = json.dumps(dict(more, a=s.head), separators=(',', ':')).encode(); h += b' '*(-len(h) % 4); b = struct.pack('<4sI', b'LGF1', len(h))+h+b''.join(s.data); Path(path).write_bytes(b); print(path, len(b), 'bytes, zlib', len(zlib.compress(b, 6)))

EYE = np.array([3.11645442, 3.60158458, 7.98229861]); BALL = 1.5773
def lids(x, ids, eye, R):
    """For the points round one eye (all in the frame of the left eye): turn (rad) about the sideways axis of the eyeball that shuts the upper and the lower lid."""
    d = x-eye; phi = np.arctan2(d[:, 1], d[:, 2]); ring = ids; X = x[ring, 0]; mid = np.interp(X, [X.min(), X.max()], [x[ring[X.argmin()], 1], x[ring[X.argmax()], 1]])
    up, lo = ring[x[ring, 1] > mid], ring[x[ring, 1] <= mid]
    line = lambda k: (lambda o: np.interp(x[:, 0], x[o, 0], phi[o]))(k[np.argsort(x[k, 0])])
    U, L = line(up), line(lo); gap = np.maximum(0, U-L)*(x[:, 0] >= X.min())*(x[:, 0] <= X.max()); r = np.linalg.norm(d, axis=1); near = 1-step(R*1.18, R*1.5, r); front = d[:, 2] > -.2*R
    isup = phi > (U+L)/2; a, b = phi-U, L-phi
    wu = np.where(isup, 1-step(.10, .62, a), 0)*near*front; wl = np.where(~isup, 1-step(.10, .60, b), 0)*near*front
    ends = np.where(x[:, 0] < X.min(), 1-step(0, .35, X.min()-x[:, 0]), np.where(x[:, 0] > X.max(), 1-step(0, .35, x[:, 0]-X.max()), 1)); return wu*gap, wl*gap, float(gap.max()), np.maximum(np.where(isup, 1-step(.10, .62, a), 0), np.where(~isup, 1-step(.10, .60, b), 0))*near*front*ends

def older(y, eyes, age):
    """The shape of an older face (choices, from the usual descriptions of facial ageing): thinner and longer lips, jowls, hollow cheeks and temples, a fold beside the nose, bags, a lower brow and nose tip, loose skin at the neck."""
    a = min(1.1, max(0, (age-42)/33)); n = 14062
    if not a: return y
    p = y[:n]; s = np.sign(p[:, 0]); X = abs(p[:, 0]); q = np.c_[X, p[:, 1:]]; d = np.zeros((n, 3)); outer = np.arange(n) < 11248
    def lump(c, r, v): g = np.exp(-(((q-c)/r)**2).sum(1)); d[:] += g[:, None]*np.array(v, float)
    lump((3.7, -5.6, 8.6), (1.2, 1.2, 1.8), (.20, -.55, .15)); lump((2.4, -6.3, 9.6), (.6, .9, 1.2), (-.05, .10, -.22)) # jowl, and the notch in front of it
    lump((4.6, -1.6, 8.4), (1.3, 1.6, 1.8), (-.38, 0, -.22)); lump((5.8, 4.6, 7), (1.3, 1.5, 2), (-.32, 0, -.10)) # cheek and temple
    lump((3.1, -1.7, 10), (.75, 1.1, 1.2), (.08, -.25, .24)); lump((2.55, -2.9, 10.3), (.35, .8, 1), (0, 0, -.16)) # fold beside the nose and mouth
    lump((3.0, .9, 10), (1.2, .45, 1.2), (0, -.05, .16)); lump((2.6, .1, 10.3), (1.1, .4, 1.2), (0, 0, -.14)); lump((3.9, 5.1, 9.9), (1.6, .8, 1.6), (0, -.32, .06)) # bag, groove under it, outer brow
    lump((0, -.2, 12.6), (1.1, .9, 1.4), (0, -.28, 0)); lump((2.5, -3.6, 10.2), (.7, .7, 1), (0, -.18, -.03)); lump((0, -8.6, 7.4), (1.3, 1.3, 2.4), (0, -.55, .1)); lump((1.1, -11, 5), (.45, 2.2, 1.6), (0, 0, .28))
    line = -3.45; h = p[:, 1]-line; lip = (1-step(1.7, 2.7, X))*step(8.5, 9.8, p[:, 2])*outer; t = np.clip(abs(h), 0, 2.4); flat = .42*t*(1-step(.55, 2.3, t)); d[:, 1] -= np.sign(h)*flat*lip; d[:, 2] -= .16*np.exp(-((t-.5)/.45)**2)*lip
    far = np.min([np.linalg.norm(p-e, axis=1)/r for e, r in eyes], axis=0); d *= step(1.12, 1.6, far)[:, None]; d[:, 0] *= s; y = y.copy(); y[:n] += a*d; return y

def person(z, h, name, form):
    r = np.random.default_rng(zlib.crc32(name.encode())); c = np.r_[SHAPE[name], r.normal(0, .75, 27)]; c[3:] = np.clip(c[3:], -1.3, 1.3)
    x = z['neutral']+np.tensordot(c, z['identity'][:30], 1); cheek, jaw, nose = h['shape'][8:11]
    wide = lambda p: cheek+(jaw-cheek)*(1-step(-7.3, 2.7, p[:, 1])); inner = step(-12, -8, x[:, 1])
    y = x.copy(); y[:, 0] *= 1+(wide(x)-1)*inner; k = step(8.8, 12.6, x[:, 2])*(1-step(1.7, 3.6, abs(x[:, 0])))*step(-2.2, -.6, x[:, 1])*(1-step(3, 5.4, x[:, 1])); y[:, 2] += (nose-1)*2.5*k*step(9, 12.6, x[:, 2])
    # below the collar the neck is a plain tube: the clothes and the earlier chest cover it
    low = (1-step(-9.4, -5.8, y[:14062, 1]))*np.maximum(1-step(1.5, 4.5, y[:14062, 2]), 1-step(-14.5, -10.5, y[:14062, 1])); q = np.c_[y[:14062, 0]/5.5, (y[:14062, 2]+.9)/5.4]; r_ = np.linalg.norm(q, axis=1); k = np.where(r_ > 1, 1+low*(1/np.maximum(r_, 1e-6)-1), 1); y[:14062, 0] *= k; y[:14062, 2] = (y[:14062, 2]+.9)*k-.9
    eyes = []
    for lo in (21451, 23021): # left, right: the eyeball stays round, and the lids move with it as one piece
        b = x[lo:lo+770]; A = np.c_[2*b, np.ones(len(b))]; q = np.linalg.lstsq(A, (b**2).sum(1), rcond=None)[0]; e, R = q[:3], np.sqrt(q[3]+q[:3]@q[:3]); m = np.array([e[0]*wide(e[None])[0], e[1], e[2]]); w = 1-step(R*1.05, R*1.9, np.linalg.norm(x-e, axis=1)); y += w[:, None]*(x+(m-e)-y); eyes.append((m, R)); v = y[:9409]-m; r_ = np.linalg.norm(v, axis=1); y[:9409] = m+v*np.where((r_ < R*1.015) & (v[:, 2] > -.1*R), R*1.015/np.maximum(r_, 1e-6), 1)[:, None]
    return older(y, eyes, h['age']), eyes

def main():
    z = load(sys.argv[1]); heads = json.load(open(sys.argv[2])); f = Face(z); f.jawall = f.jaw; n = f.n; x = f.x; ms = f.m
    pull = [m for m in ms if any(k in m for k in ('skin', 'belly', 'ring', 'lips'))]; U = f.solve(np.stack([f.force(m) for m in pull], 2)); W = np.clip(f.jawweight()/.92, 0, 1); own, angle = share(z); print('jaw-open shape of the source: %.1f degrees' % np.degrees(angle), 'lips', own[[5533, 5517]], W[[5533, 5517]])
    rim = W-own[:n]; bag = np.arange(11248, 13294); on = np.unique(z['F'][((z['F'] < 9409) & (z['F'] >= 0)).any(1) & ((z['F'] >= 11248) & (z['F'] < 13294)).any(1)]); on = on[on < 9409]; dd, kk = cKDTree(x[on]).query(x[bag]); W[bag] = np.clip(own[bag]+rim[on][kk]*np.exp(-(dd/.6)**2), 0, 1)
    U = lining(f, own, U)
    # skin points: the pairs of place and picture place; extra pairs go to the end
    F, FT = z['F'], z['FT']; keep = (F.max(1) < 14062) & ~((x[np.minimum(F.max(1), 14061), 1] < -18.5)); T, TT = tris(F[keep], FT[keep]); uv = z['vt'].copy(); first = -np.ones(n, int); dup, dv, seen, I = [], [], {}, np.empty_like(T); UV = np.zeros((n, 2))
    for t in range(len(T)):
        for k in range(3):
            v, w = T[t, k], TT[t, k]
            if first[v] < 0: first[v] = w; UV[v] = uv[w]
            if first[v] == w or np.allclose(uv[first[v]], uv[w], atol=1e-5): I[t, k] = v
            else:
                if (v, w) not in seen: seen[v, w] = n+len(dup); dup.append(v); dv.append(uv[w])
                I[t, k] = seen[v, w]
    UV = np.r_[UV, np.array(dv).reshape(-1, 2)]; UV[:, 0] /= 2; UV[:, 1] = 1-UV[:, 1]; print(n, 'points', len(dup), 'extra', len(T), 'triangles')
    if 'skin' in sys.argv[3:] or not (OUT/'skin.jpg').exists(): paint(f, z)
    P = Pack(); P.put('uv', np.rint(np.clip(UV, 0, 1)*65535).astype('<u2')); P.put('dup', np.array(dup, '<u2')); P.put('tri', I.astype('<u2')); P.put('jaw', np.rint(W*65535).astype('<u2'))
    inside = np.where(np.arange(n) >= 13294, 2, np.where(np.arange(n) >= 11248, 1, 0)).astype('u1'); P.put('part', inside); P.put('mirror', f.mirror.astype('<u2'))
    info = []
    for i, m in enumerate(pull):
        u = U[:, :, i]; d = np.linalg.norm(u, axis=1); most = d[:9409].max(); m['F'] = round(AIM[m['id']]/10/most, 2); u = u*m['F']; ids = np.where(d*m['F'] > .007)[0]; k = abs(u[ids]).max()/127
        P.put('i_'+m['id'], ids.astype('<u2')); P.put('u_'+m['id'], np.rint(u[ids]/k).astype('i1'), float(k)); m['Fu'] = m['F']; w = np.linalg.norm(f.force(m), axis=1)
        m['s'] = round(float((u*f.force(m)).sum()), 4); m['run'] = round(.45*m['L'], 3) # shortening at full force; a muscle that is 45 % shorter has no force left (choice)
        m['F'] = round(m['F']/(1-m['s']/m['run']), 2) # so the aim is met with the loss of force by shortening
        info.append((m['id'], m['F'], round(most*m['F']*10, 1), len(ids), m['s']))
    print(*info, sep='\n')
    # shortening of muscle a (left) by 1 N of muscle b: same side, then other side
    Fp = [f.force(m) for m in pull]; flip = np.array([-1, 1, 1]); C = np.array([[[(p*U[:, :, k]).sum() for k in range(len(pull))] for p in Fp], [[(p*(U[:, :, k][f.mirror]*flip)).sum() for k in range(len(pull))] for p in Fp]]); P.put('link', C.astype('<f4'))
    # points near each insertion, to draw the muscles
    tree = cKDTree(x[:9409])
    for m in ms:
        if 'skin' in m: m['at'] = tree.query(np.array(m['skin']))[1].tolist()
        if 'belly' in m: m['at'] = tree.query(np.array([[5.6, -5.0, 4.6], [5.2, -5.4, 5.6]] if m['id'] == 'masseter' else [[6.0, .6, 6.4], [5.8, .4, 6.8]]))[1].tolist()
        if 'ring' in m: R = m['ring']; t = np.radians(np.linspace(R['from'], R['to'], 13)); m['at'] = [int(k) for k in np.where(x[:9409, 2] > 5)[0][cKDTree(x[:9409][x[:9409, 2] > 5, :2]).query(np.c_[R['c'][0]+R['rx']*np.cos(t), R['c'][1]+R['ry']*np.sin(t)])[1]]]
        if 'lips' in m: C = np.array([[0, -1.75, 11.4], [.9, -1.75, 11.2], [1.9, -2.2, 10.7], [2.8, -2.85, 10.1], [3.15, -3.5, 9.8], [2.9, -4.3, 9.9], [2.0, -4.85, 10.4], [1.0, -5.1, 10.9], [0, -5.15, 11.1]] if m['lips'] == 'outer' else [[0, -2.75, 11.85], [.8, -2.75, 11.6], [1.6, -3.0, 11.0], [2.2, -3.3, 10.5], [2.45, -3.5, 10.2], [2.2, -3.75, 10.4], [1.5, -3.95, 10.9], [.8, -4.05, 11.35], [0, -4.1, 11.5]]); m['at'] = tree.query(C)[1].tolist()
        if m.get('lid'): t = np.linspace(.08, .92, 9); m['at'] = [int(k) for k in tree.query(np.c_[1.75+2.75*t, 3.45+(.95 if m['lid'] == 'close' else .75)*np.sin(np.pi*t), 9.35-.9*(t-.4)**2])[1]]
    # contact pairs of the lips: the lowest inner points of the upper lip against the highest of the lower lip
    N = f.N; col = np.linspace(-1.9, 1.9, 19); up, lo = [], []
    for c in col:
        k = np.where((abs(x[:9409, 0]-c) < .17) & (x[:9409, 2] > 9) & (abs(x[:9409, 1]+3.4) < .8))[0]; k = k[x[k, 2] > x[k, 2].max()-1.0]; a = k[(N[k, 1] < -.35) & (own[k] < .5)]; b = k[(N[k, 1] > .35) & (own[k] > .5)]; up.append(int(a[x[a, 1].argmin()])); lo.append(int(b[x[b, 1].argmax()]))
    P.put('lipU', np.array(up, '<u2')); P.put('lipL', np.array(lo, '<u2')); print('lip gaps mm', ((x[up, 1]-x[lo, 1])*10).round(1))
    # contact response: the same layer under a pair of equal and opposite pushes at 9 places
    C = np.zeros((n, 3, 9)); band = col[1::2]
    for k, c in enumerate(band):
        for side, s in ((up, 1), (lo, -1)): w = f.patch([[c, x[side[2*k+1], 1], x[side[2*k+1], 2]]], .4)*((own[:n] < .5) if s > 0 else (own[:n] > .5)); w /= w.sum(); C[:, 1, k] += s*w
    Q = lining(f, own, f.solve(C))
    for k in range(9): u = Q[:, :, k]; d = np.linalg.norm(u, axis=1); ids = np.where(d > .012*d.max())[0]; s = abs(u[ids]).max()/127; P.put(f'i_c{k}', ids.astype('<u2')); P.put(f'u_c{k}', np.rint(u[ids]/s).astype('i1'), float(s))
    ri = ring_of(F); ri = ri[x[ri, 0] > 0]; mid = np.interp(x[ri, 0], [2.05, 4.45], [3.38, 3.45]); up_ = x[ri, 1] > mid; order = lambda k: k[np.argsort(x[k, 0])]; P.put('lashU', order(ri[up_]).astype('<u2')); P.put('lashL', order(ri[~up_]).astype('<u2'))
    # The source has its lips 0.5 mm open. Close them at rest with the same layer.
    g0 = np.array([x[up[2*k+1], 1]-x[lo[2*k+1], 1] for k in range(9)]); A_ = np.array([[Q[up[2*k+1], 1, j]-Q[lo[2*k+1], 1, j] for j in range(9)] for k in range(9)]); global CLOSE; CLOSE = Q@np.linalg.solve(A_, -np.maximum(g0, 0)); print('lips closed at rest, largest move mm', (np.linalg.norm(CLOSE, axis=1).max()*10).round(2))
    # lines (wrinkles): for each point its two neighbours along the direction in which the skin folds
    dirA, dirB = folds(x); nb = [[] for _ in range(n)]
    for a, b in np.unique(np.sort(np.r_[T[:, :2], T[:, 1:], T[:, [0, 2]]], 1), axis=0): nb[a].append(b); nb[b].append(a)
    def two(D): # second neighbours, for a smoother measure
        o = np.zeros((n, 2), int)
        for i in range(n):
            k = list({j for a in nb[i] for j in nb[a]}|set(nb[i])); e = x[k]-x[i] if k else np.zeros((1, 3)); c = (e@D[i])/np.maximum(np.linalg.norm(e, axis=1), 1e-6)*np.minimum(1, np.linalg.norm(e, axis=1)/.2) if k else np.zeros(1); o[i] = [k[c.argmax()], k[c.argmin()]] if k else [i, i]
        return o
    P.put('foldA', two(dirA).astype('<u2')); P.put('foldB', two(dirB).astype('<u2'))
    ao = shade(x, f.N, T); W_ = f.W; ao = .5*ao+.5*(W_@ao)/np.maximum(np.asarray(W_.sum(1)).ravel(), 1); P.put('shade', np.rint(255*np.clip(ao, 0, 1)).astype('u1')); print('shade: cheek %.2f, nostril %.2f' % (ao[tree.query((4.2, .2, 9.4))[1]], ao[tree.query((.6, .1, 11.4))[1]]))
    # hard parts: teeth and gums with the skull, and with the jaw and the tongue
    hard = [((F[:, 0] >= 14062) & (F[:, 0] < 21451))]; Fh = F[hard[0]]; H = np.unique(Fh[Fh >= 0]); lut = -np.ones(len(z['neutral']), int); lut[H] = np.arange(len(H)); Th = lut[tris(Fh)]; p = z['neutral'][H].copy(); p[:, 2] -= .35*(1-step(-5.9, -5.1, p[:, 1]))+.45*step(-1.9, -1.1, p[:, 1])*(p[:, 2] > 9) # the roots of the teeth stay clear of the skin
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components
    lab = connected_components(sp.coo_matrix((np.ones(2*len(Th)), (np.r_[Th[:, 0], Th[:, 1]], np.r_[Th[:, 1], Th[:, 2]])), shape=(len(H),)*2), directed=False)[1]; kind = np.zeros(len(H), 'u1')
    for l in np.unique(lab): s = lab == l; kind[s] = (0 if H[s].min() >= 17039 else 1) | (2 if p[s, 1].mean() < -3.35 else 0)
    tongue = (kind & 1 > 0) & (abs(p[:, 0]) < 1.9) & (p[:, 2] < 9.6); print('hard parts', len(H), 'components', [(int((lab == l).sum()), int(kind[lab == l][0]), p[lab == l].mean(0).round(1).tolist()) for l in np.unique(lab) if (lab == l).sum() > 400])
    P.put('hard', np.rint(p*1000).astype('<i2'), .001); P.put('hardTri', Th.astype('<u2')); P.put('hardKind', kind); hw = own[H]; P.put('hardJaw', np.rint(255*hw).astype('u1'))
    P.write(OUT/'face.bin', muscles=ms, marks={k: int(tree.query(v)[1]) for k, v in MARKS.items()}, points=n, extra=len(dup), condyle=[0, .7, 2.7])
    ring = ring_of(F)
    allx = {}
    for name, h in heads.items(): allx[name] = head(z, f, h, name, ring, H, UV, T)

def ring_of(F): r = np.unique(F[((F < 9409).any(1)) & (F >= 13294).any(1) & (F.max(1) < 13678)].ravel()); return r[(r < 9409) & (r >= 0)]

def shade(x, N, T, dirs=120, H=220):
    """Share of the sky that each point sees past the head itself (depth pictures from many sides)."""
    k = np.arange(dirs)+.5; ph, th = np.arccos(1-2*k/dirs), np.pi*(1+5**.5)*k; D = np.c_[np.cos(th)*np.sin(ph), np.cos(ph), np.sin(th)*np.sin(ph)]; r = np.random.default_rng(3); b = r.random((len(T), 14, 2)); f = b.sum(2) > 1; b[f] = 1-b[f]; P = (x[T[:, 0]][:, None]+b[..., :1]*(x[T[:, 1]]-x[T[:, 0]])[:, None]+b[..., 1:]*(x[T[:, 2]]-x[T[:, 0]])[:, None]).reshape(-1, 3); P = np.r_[P, x]; see = np.zeros(len(x)); tot = np.zeros(len(x))
    for d in D:
        u = np.cross(d, [0, 1, .1]); u /= np.linalg.norm(u); v = np.cross(d, u); lo = -22.; px = lambda q: (((q@u-lo)/44*H).astype(int).clip(0, H-1)*H+((q@v-lo)/44*H).astype(int).clip(0, H-1)); buf = np.full(H*H, -99.); np.maximum.at(buf, px(P), P@d); w = np.maximum(0, N@d); see += w*(buf[px(x+.12*N)] < (x+.12*N)@d+.22); tot += w
    return see/np.maximum(tot, 1e-6)

def folds(x):
    X, y, Z = abs(x[:, 0]), x[:, 1], x[:, 2]; s = np.sign(x[:, 0]+1e-9); q = np.c_[X, y]; A = np.tile([0., 1, 0], (len(x), 1)); B = A.copy()
    d = q-[4.5, 3.4]; r = np.linalg.norm(d, axis=1); w = (r < 2.6) & (X > 4.3); A[w] = np.c_[-d[w, 1]*s[w], d[w, 0], 0*r[w]]/np.maximum(r[w], .01)[:, None] # crow's feet: across the rays
    w = (y < -.2) & (X > 1.2) & (y > -4.8); A[w] = np.c_[.75*s[w], .6+0*s[w], -.3+0*s[w]]; w = (X < 2.2) & (y < -1.4) & (y > -5.2); A[w] = [1, 0, 0]
    w = (y > 4.6) & (X < 2.6); B[w] = [1, 0, 0]; return A/np.linalg.norm(A, axis=1)[:, None], B

def head(z, f, h, name, ring, H, UV, T):
    y, eyes = person(z, h, name, h['form']); n = f.n; y[:n] += CLOSE; s = SIZE[h['form']]; up = h['shape'][0]*.001+.082
    # place: the middle between the eyes of the earlier face, 14 mm in depth from it. The scan of form F is 12.5 mm off the middle.
    flip = {'Ana': -1, 'Ruth': -1, 'Nell': -1, 'Alma': -1, 'Anya': 1, 'Jules': 1}.get(name, 0); eye = np.array([[.105, 1.6185, .0125*flip], [.092, 1.6195, 0]][h['form'] == 'M']); mid = (eyes[0][0]+eyes[1][0])/2; at = eye+[0, up, 0]
    M = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]])*s/100; front = mid+[0, 0, 1.45]; t = at-M@front; body = lambda p: p@M.T+t
    b = body(y[:n]); low = 1-step(-15, -8, y[:n, 1]); b[:, 2] -= low*eye[2]; b[:, 0] -= low*(.010 if h['form'] == 'F' else .004)
    # The scalp stays under the hair of this person: move points in, along the ray from the middle of the skull, to 3 mm below the hair surface.
    hair = h['groups'].get('8', h['groups'].get('12')); hv = np.array(hair['v']).reshape(-1, 3); ht = np.array(hair['f']).reshape(-1, 3)
    if h['form'] == 'M': hv[:, 1] += .014*max(0, (h['age']-45)/32)*step(0, .045, hv[:, 0])*step(at[1]-.09, at[1]-.03, hv[:, 1])*(1-step(at[1]+.06, at[1]+.13, hv[:, 1])) # the raised hair line of older men, as fitHair in head.js
    c = body(np.array([[0, 5.5, 1.5]]))[0]; top = np.where((f.x[:, 1] > -1) & (np.arange(n) < 11248) & ~((f.x[:, 2] > 6) & (f.x[:, 1] < 5.4)))[0]
    d = b[top]-c; R = np.linalg.norm(d, axis=1); d /= R[:, None]; far = np.full(len(top), np.inf); a0, a1, a2 = [hv[ht[:, k]] for k in range(3)]; e1, e2 = a1-a0, a2-a0
    for i in range(len(top)):
        q = np.cross(d[i], e2); det = (e1*q).sum(1); ok = abs(det) > 1e-12; inv = np.where(ok, 1/np.where(ok, det, 1), 0); tv = c-a0; u = (tv*q).sum(1)*inv; k = np.cross(tv, e1); v = (k@d[i])*inv; w = (e2*k).sum(1)*inv; hit = ok & (u >= -.01) & (v >= -.01) & (u+v <= 1.01) & (w > .03)
        if hit.any(): far[i] = w[hit].max()
    push = np.zeros(n); push[top] = np.where(np.isfinite(far), np.maximum(0, R-(far-.004)), 0); cover = np.zeros(n); cover[top] = np.isfinite(far)
    W = f.W[:n, :n]; deg = np.maximum(np.asarray(W.sum(1)).ravel(), 1)
    for _ in range(4): push = np.maximum(push, .92*(W@push)/deg)
    b[top] -= d*push[top][:, None]
    B = Pack(); mn, mx = b.min(0), b.max(0); k = float((mx-mn).max()/65000); B.put('p', np.rint((b-mn)/k-32500).astype('<i2'), k)
    lid = np.zeros((n, 2)); hold = np.zeros(n); gap = []
    for side, (e, r) in enumerate(eyes): q = y[:n].copy(); ids = ring; ex = e.copy()
    for side, (e, r) in enumerate(eyes):
        q = y[:n]*([1, 1, 1] if side == 0 else [-1, 1, 1]); c0 = e*([1, 1, 1] if side == 0 else [-1, 1, 1]); ids = np.unique(np.r_[ring, f.mirror[ring]]); near = np.where((abs(q-c0) < 3.4).all(1) & (q[:, 0] > .4) & (np.arange(n) < 14062))[0]; back = {v: i for i, v in enumerate(near)}; u, l, gp, hd = lids(q[near], np.array([back[v] for v in ids if v in back]), c0, r); lid[near, 0] += u; lid[near, 1] += l; hold[near] = np.maximum(hold[near], hd); gap.append(gp)
    B.put('lid', np.rint(lid*20000).astype('<i2'), 1/20000); B.put('hold', np.rint(hold*255).astype('u1'))
    # teeth and gums follow the person by one linear map
    p0 = z['neutral'][H]; A = np.linalg.lstsq(np.c_[p0, np.ones(len(p0))], body(y[H]), rcond=None)[0]
    dark = np.where(cover > 0, 1, 0).astype(float); dark = np.minimum(dark, step(.0, .004, np.where(np.isfinite(np.r_[far]), 1, 0)[np.searchsorted(top, np.arange(n)).clip(0, len(top)-1)]))
    B.put('hair', np.rint(255*(W@cover)/deg).astype('u1'))
    B.write(OUT/f'{name.lower()}.bin', at=((mn+32500*k)).tolist(), size=s/100, move=t.tolist(), eyes=[dict(at=body(e[None])[0].tolist(), r=r*s/100, gap=gp) for (e, r), gp in zip(eyes, gap)], hard=A.T.tolist()); print(name, 'deepest move under the hair %.1f mm' % (push.max()*1000), 'top %.3f' % b[:, 1].max()); return b

def paint(f, z):
    """Two pictures for all skins. skin.jpg: R tone, G blood, B brows. lines.jpg: R and G heights of folds of two directions, B short hair (scalp, beard)."""
    from PIL import Image
    H = 1024; x = z['neutral']; F, FT = z['F'], z['FT']; out = np.zeros((2, H, 2*H, 3), 'f4'); r = np.random.default_rng(5); V, Uu = np.mgrid[0:H, 0:H]; q = np.c_[(Uu.ravel()+.5)/H, 1-(V.ravel()+.5)/H]
    noise = lambda s, seed: (lambda a: a/a.std())(gaussian_filter(np.random.default_rng(seed).normal(size=(H, H)), s, mode='wrap'))
    for part, (lo, hi) in enumerate([(0, 9409), (9409, 11248)]):
        m = ((F >= lo) & (F < hi)).any(1) & (F.max(1) < 11248) & ((z['vt'][np.maximum(FT, 0), 0].min(1) >= part-1e-6)) & (z['vt'][np.maximum(FT[:, :3], 0), 0].max(1) <= part+1.0001); ids = F[m].ravel(); t = FT[m].ravel(); ok = ids >= 0; ids, t = ids[ok], t[ok]; t, k = np.unique(t, return_index=True); ids = ids[k]; uv = z['vt'][t]-[part, 0]
        from scipy.interpolate import NearestNDInterpolator
        P = LinearNDInterpolator(uv, x[ids])(q); bad = np.isnan(P[:, 0]); P[bad] = NearestNDInterpolator(uv, x[ids])(q[bad]); P = P.reshape(H, H, 3).astype('f4'); X, Y, Z = abs(P[..., 0]), P[..., 1], P[..., 2]; sx = P[..., 0]; G = lambda cx, cy, a, b=None: np.exp(-((X-cx)/a)**2-((Y-cy)/(b or a))**2)
        front = step(5, 8, Z)
        tone = .5+.010*noise(1.0, 1)+.012*noise(3, 2)+.03*noise(14, 3)+.02*noise(60, 4); tone -= .075*G(3.0, 2.35, 1.5, .5)*front; tone -= .05*G(3.2, 4.6, 1.7, .55)*front; tone -= .06*G(2.2, 3.4, .6, .9)*front; tone += .03*G(3.8, .6, 1.6, 1.2)*front; tone += .02*G(0, 8.5, 3, 2)*front
        spots = gaussian_filter((r.random((H, H)) > .99965).astype('f4'), 1.1); tone -= np.minimum(.10, spots*.9)*(front*.7+.3)
        # lips: between the two edges of the red part
        cor = 2.5; k = np.clip(X/cor, 0, 1); topE = np.interp(X, [0, .35, .75, 1.3, 2.0, 2.5], [-2.62, -2.52, -2.42, -2.62, -3.12, -3.5]); lowE = np.interp(X, [0, .6, 1.2, 1.8, 2.3, 2.5], [-4.42, -4.40, -4.25, -3.98, -3.68, -3.52]); lips = step(-.10, .05, topE-Y+.02*noise(5, 7))*step(-.10, .05, Y-lowE+.02*noise(5, 8))*(X < 2.6)*(Z > 8.6)
        blood = .16+.02*noise(5, 5)+.03*noise(26, 6); blood += .22*G(4.3, -.6, 1.9, 1.5)*front+.16*G(0, -.2, 1.3, 1.0)*step(10.5, 12, Z)+.10*G(0, -6.6, 1.3, .8)*front+.10*G(3.1, 3.5, 2.0, 1.1)*front; blood += .16*(1-step(1.5, 3.2, Z))*step(7.0, 7.8, X)*step(-2.6, -1.2, Y)*(1-step(5, 6.5, Y)); blood = np.where(lips > 0, np.maximum(blood, blood*(1-lips)+lips*(.86+.05*noise(2.2, 9)*1)), blood); tone -= .05*lips; tone -= .10*np.exp(-((Y-np.interp(X, [0, 1, 2.2, 2.5], [-3.36, -3.34, -3.49, -3.52]))/.07)**2)*(X < 2.6)*(Z > 9)
        rim = np.zeros_like(X)
        # brows: single hairs along the brow line
        brow = np.zeros((H, H), 'f4')
        if part == 0:
            best = cKDTree(uv).query
            front_ids = np.where((x[:9409, 2] > 6.0) & (x[:9409, 1] > 4) & (x[:9409, 1] < 8))[0]; t2 = {}
            for i_, t_ in zip(ids, t): t2.setdefault(i_, t_)
            fi = np.array([i for i in front_ids if i in t2]); toUV = LinearNDInterpolator(x[fi][:, :2], z['vt'][[t2[i] for i in fi]])
            for s in (-1, 1):
                for i in range(520):
                    a = r.random()**.9; bx = 1.15+a*4.75+(r.random()**2*.55 if a < .1 else 0)-(r.random()**2*.35 if a < .05 else 0); cy = np.interp(a, [0, .25, .6, .8, 1], [5.42, 5.68, 6.02, 5.95, 5.40]); half = np.interp(a, [0, .12, .5, .8, 1], [.15, .33, .27, .17, .05]); by = cy+half*r.uniform(-1, 1); ang = np.radians(np.interp(a, [0, .15, .5, 1], [82, 55, 20, -28])+r.normal(0, 9)-np.sign(by-cy)*np.interp(a, [0, .3, 1], [0, 16, 12])); L = r.uniform(.35, .62)*np.interp(a, [0, .2, 1], [.75, 1, .75]); t_ = np.linspace(0, 1, 14); lx = bx+L*t_*np.cos(ang-.25*t_); ly = by+L*t_*np.sin(ang-.25*t_); w = toUV(np.c_[s*lx, ly]); w = w[~np.isnan(w[:, 0])]
                    for (u_, v_), e in zip(w, np.linspace(1, .25, len(w))):
                        px, py = u_*H-.5, (1-v_)*H-.5; ix, iy = int(px), int(py)
                        for dx in (0, 1):
                            for dy in (0, 1): brow[iy+dy, ix+dx] = max(brow[iy+dy, ix+dx], e*(1-abs(px-ix-dx))*(1-abs(py-iy-dy))*1.35)
            brow = np.clip(gaussian_filter(brow, .45)*1.5+.22*gaussian_filter(np.minimum(1, brow), 5), 0, 1)
        out[0, :, part*H:(part+1)*H] = np.stack([tone, np.clip(blood, 0, 1), brow], 2)
        # folds: A lift of the brow, crow's feet, smile fold, lines round the lips. B frown lines, root of the nose, chin.
        wob = .10*noise(40, 11); A = np.zeros((H, H), 'f4'); Bf = np.zeros((H, H), 'f4'); line = lambda d, w: np.exp(-(d/w)**2)
        for i, yy in enumerate([6.95, 7.75, 8.6, 9.5]): A += line(Y-yy-.25*np.sin(X*.9+i)*.6-wob-.10*X*(i < 2), .075+.01*i)*(1-step(3.6, 5.4, X))*step(4, 7, Z)*(.8+.2*np.sin(X*3+i*2))
        dx, dy = X-4.65, Y-3.42; rr = np.hypot(dx, dy); th = np.degrees(np.arctan2(dy, dx))
        for a in (-38, -17, 3, 22, 40): A += .9*line((th-a-8*np.sin(rr*1.5+a))*np.pi/180*rr, .06)*step(.25, .7, rr)*(1-step(1.3, 2.3, rr))*(X > 4.5)
        for d in (.42, .75): A += .5*line(Y-(np.interp(X, [1.9, 3.1, 4.4], [3.25, 2.95, 3.25])-d), .06)*step(1.9, 2.5, X)*(1-step(3.8, 4.6, X))*front
        nx = np.interp(Y, [-4.6, -3.4, -2.2, -1.0, 0.1], [3.45, 3.35, 2.95, 2.2, 1.55]); A += 1.1*line(X-nx, .16)*step(-4.8, -3.6, Y)*(1-step(-.4, .3, Y))*(Z > 8)
        for k_ in range(9): A += .22*line(X-(.18+k_*.29)-.05*np.sin(Y*3+k_), .045)*(step(-2.35, -1.9, Y)*(1-step(-1.7, -1.25, Y))+.0)*(Z > 9)
        for c_, w_ in ((.62, .085), (.95, .06), (.25, .05)): Bf += (1. if c_ > .5 else .5)*line(X-c_-.06*(Y-5.5)-.4*wob, w_)*step(4.5, 5.2, Y)*(1-step(6.2, 7.1, Y))*(Z > 9)
        for yy in (3.9, 4.3): Bf += .8*line(Y-yy-.15*X, .06)*(1-step(.6, 1.2, X))*(Z > 9)
        Bf += .5*np.clip(noise(5, 13), 0, 2)*G(.5, -6.3, 1.1, .75)*(Z > 9)
        lineH = lambda X_, Y_, Z_: Y_ > 0
        # hair on the scalp: behind this depth at each height, with a strip in front of the ear
        zl = np.interp(Y, [-5, -3.6, -2, 0, 1.0, 2.2, 3.4, 5.2, 6.6, 7.8, 8.8, 9.6, 11], [-4.5, -3.4, -2.6, -2.4, 4.0, 4.25, 4.5, 5.0, 6.3, 7.0, 8.0, 9.6, 12]); ear = (X > 7.0) & (Y < 7) & (Y > -2.4) & (Z > -2.2) & (Z < 2.7)
        scalp = (1-step(-.45, .45, Z-zl+.14*noise(6, 15)))*step(-5.2, -3.8, Y)*~ear*(1-step(3.2, 2.2, Y+.15*noise(4, 16)) if False else ~ear*1.)*np.where((Z > -2.4) & (Y < 4), step(1.9, 3.4, Y+.16*noise(4, 16))*step(2.2, 3.2, Z), 1)
        beard = np.maximum(step(-3.4, -4.3, Y) if False else 1-step(-4.4, -3.6, Y-.62*np.maximum(0, X-3.0)), G(0, -1.95, 2.6, .55))*step(-9.4, -6.2, Y+.2*(10-Z)*0)*(1-lips)*step(2.6, 3.6, Z)*(1-.6*G(1.5, -4.6, .5, .35)); fine = np.clip(.75+.35*noise(.8, 17), 0, 1.4)
        out[1, :, part*H:(part+1)*H] = np.stack([np.clip(A, 0, 1), np.clip(Bf, 0, 1), np.clip(np.where(scalp > beard*.5, .5+.5*scalp, .46*np.clip(beard*fine, 0, 1)), 0, 1)], 2)
    for a, k in zip(out, ('skin', 'lines')): Image.fromarray(np.rint(np.clip(a, 0, 1)*255).astype('u1')).save(OUT/f'{k}.jpg', quality=86, subsampling=0); print(k, (OUT/f'{k}.jpg').stat().st_size)

if __name__ == '__main__': main()
