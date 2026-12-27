"""From the drapes at rest to the mesh of the outfit: python3 finish.py <work folder>. Before: drape.py rest, weights.py for both garments, boots.py. Adds buttons, belt loops and turned edges, the numbers for the shader
(place on the pattern, distance to the nearest seam and to the free edge, way along it, shade) and writes outfit.json for file.mjs."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import drape, view
from drape import make, way, over, near_edge, ease, unit, boots, sample_all
from patterns import cut
from weights import ROW
from scipy.spatial import cKDTree
W = drape.W = sys.argv[1] if len(sys.argv) > 1 else None
LINEN, INNER, HORN, DENIM, METAL, LEATHER, SOLE, LINING = 7, 8, 9, 10, 11, 12, 13, 14   # PART in src/engine/ana/outfit-wgsl.js
NUMBER = dict(front=0, back=1, yoke=2, sleeve=3, turn=4, stand=5, leaf=6, band=2)
SEAMS = dict(front=['side', 'arm', 'shoulder1', 'shoulder2', 'shoulder3', 'neck'], back=['side', 'arm', 'yoke'], yoke=['low', 'shoulder1', 'shoulder2', 'shoulder3', 'arm', 'neck'], sleeve=['under1', 'under2', 'capF', 'capY', 'capB'], turn=['side1', 'side2'], stand=['low1', 'low2'], leaf=[])
FREE = dict(front=['hem'], back=['hem'], yoke=[], sleeve=[], turn=['top'], stand=['tab', 'front', 'fold'], leaf=['front', 'edge'])
JSEAMS = dict(front=['side', 'inner', 'middle'], back=['side', 'inner', 'middle'], band=[]); JFREE = dict(front=['foot'], back=['foot'], band=[])
LIPS = dict(shirt=[('front', ['hem'], 1.1), ('back', ['hem'], 1.1), ('turn', ['top'], 1.6), ('leaf', ['front', 'edge'], 1.8), ('stand', ['tab', 'front'], 1.8), ('front', ['open'], 1.6)], jeans=[('front', ['foot'], 2.4), ('back', ['foot'], 2.4), ('band', ['top'], 2.4)])
WIDE = 7   # mm, how far a turned edge goes back under the cloth
base = lambda n: n[:-1]
def weigh(b, w):
    """The bones of several points with their weights as one point: the six largest."""
    u, k = np.unique(b.ravel(), return_inverse=True); v = np.zeros(max(6, len(u))); np.add.at(v, k, w.ravel()); u = np.r_[u, np.zeros(len(v) - len(u), int)]; o = np.argsort(-v)[:6]; return u[o], v[o]/v[o].sum()

def nearest_edge(p, names):
    """Distance in the pattern to the named edges, and the way along the nearest one."""
    d = np.full(len(p.X), 60.); s = np.zeros(len(p.X)); e = dict(p.edges)
    for k in names:
        l = cut(e[k], 400); a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(l, axis=0), axis=1))]; q, i = cKDTree(l).query(p.X); b = q < d; d[b] = q[b]; s[b] = a[i[b]] + 300*names.index(k)
    return d, s
def normals(x, T, group):
    n = np.zeros((int(group.max()) + 1, len(x), 3)); f = np.cross(x[T[:, 1]] - x[T[:, 0]], x[T[:, 2]] - x[T[:, 0]])
    for k in range(3): np.add.at(n, (group, T[:, k]), f)
    return unit(n)
def bary(p, q):
    """Triangle of the piece at the flat place q, and its shares."""
    A = p.X[p.T]; v0, v1, v2 = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0], q - A[:, 0]; det = v0[:, 0]*v1[:, 1] - v0[:, 1]*v1[:, 0]; u = (v2[:, 0]*v1[:, 1] - v2[:, 1]*v1[:, 0])/det; v = (v0[:, 0]*v2[:, 1] - v0[:, 1]*v2[:, 0])/det; k = np.argmax(np.minimum(np.minimum(u, v), 1 - u - v)); return p.T[k], np.array([1 - u[k] - v[k], u[k], v[k]]), k
class Out:
    def __init__(s): s.v = {k: [] for k in ('pos', 'nor', 'uv', 'piece', 'd', 'free', 'along', 'part', 'b', 'w', 'shape', 'lift')}; s.T = []; s.garment = []; s.lips = []; s.n = 0
    def add(s, T, garment, **v):
        m = len(v['pos']); full = lambda a: np.broadcast_to(np.asarray(a), (m,)).copy() if np.ndim(a) == 0 else np.asarray(a)
        for k in s.v: s.v[k].append(full(v.get(k, np.zeros((m, 18)) if k == 'shape' else 0)))
        s.T.append(np.asarray(T) + s.n); s.garment.append(np.full(len(T), garment)); s.n += m; return s.n - m
def cloth(out, kind, garment, part_of, seams, free):
    S, G = make(kind); Z = np.load('%s/%s-weights.npz' % (W, kind)); x = np.load('%s/%s-rest.npy' % (W, kind)) + Z['room']; T = S['T']; placed = {}; shape = (Z['shape'] if 'shape' in Z else np.zeros((len(x), 6, 3))).reshape(-1, 18); lift = Z['lift'] if 'lift' in Z else np.zeros(len(x)); names = S['names']; group = np.array([dict(turn=1, stand=2, leaf=3).get(base(n), 0) for n in names]); N = normals(x, T, group[S['piece']]); at = {}
    if kind == 'shirt':   # the outer turn of the sleeve moves as the cloth under it, so that the one never comes through the other
        b, w = Z['b'].copy(), Z['w'].copy(); own = [np.unique(np.concatenate([S['own'][n] for n in names if base(n) == k])) for k in ('turn', 'sleeve')]; up = np.setdiff1d(own[0], own[1]); near = own[1][cKDTree(x[own[1]]).query(x[up])[1]]; b[up], w[up], shape[up], lift = b[near], w[near], shape[near], lift.copy(); lift[up] = lift[near]; Z = dict(Z, b=b, w=w, lift=lift); out_ = np.zeros((len(x), 3)); high = np.zeros(len(x)); m = N[0][near]; out_[up] = m; high[up] = ((x[up] - x[near])*m).sum(1)
        t = T[np.isin(T, own[1]).all(1)]; g = np.array([(i, j, 5 - i - j) for i in range(6) for j in range(6 - i)])/5; q = np.einsum('kb,tbc->tkc', g, x[t]).reshape(-1, 3)   # also between the points: a fold of the sleeve can lie higher than the nearest point
        for i, l in zip(up, cKDTree(q).query_ball_point(x[up], 14)):
            if l: v = x[i] - q[l]; h = v @ out_[i]; side = np.linalg.norm(v - h[:, None]*out_[i], axis=1) < 6; high[i] = min(high[i], h[side].min()) if side.any() else high[i]
    for i, name in enumerate(names):
        p = S['pieces'][name]; o = S['own'][name]; n = N[group[i]][o]; k = base(name); d, s1 = nearest_edge(p, seams[k]); f, s2 = nearest_edge(p, free[k]); t = p.T[(o[p.T[:, 0]] != o[p.T[:, 1]]) & (o[p.T[:, 1]] != o[p.T[:, 2]]) & (o[p.T[:, 0]] != o[p.T[:, 2]])]
        off = out_[o]*np.clip(np.minimum(3.2, .3*p.X[:, 1]) - high[o], 0, 16)[:, None] if k == 'turn' else 0   # the outer turn of the sleeve stays off the cloth under it, also where it slipped below it in the drape (9.5 mm)
        placed[name] = x[o] + off; at[name] = out.add(t, garment, pos=placed[name], nor=n, uv=p.X, piece=NUMBER[k], d=d, free=np.minimum(f, 50), along=np.where(d < f, s1, s2), part=part_of(k), b=Z['b'][o], w=Z['w'][o], shape=shape[o], lift=lift[o])
    # turned edges: a narrow strip that goes back under the cloth, so that an edge has the thickness of its layers. Its inner line lies under the cloth that is really there, WIDE mm from the edge in the pattern, and moves with it.
    for k, edges, thick in LIPS[kind]:
        for name in (k + 'R', k + 'L'):
            p = S['pieces'][name]; o = S['own'][name]; i0 = at[name]; N_ = N[group[names.index(name)]][o]; g = np.array([(i, j, 6 - i - j) for i in range(1, 5) for j in range(1, 6 - i)])/6; pool = np.einsum('kb,tbc->tkc', g, p.X[p.T]).reshape(-1, 2); inside = cKDTree(pool)
            for e in edges:
                line = np.array(p.at[e]); line = line[np.r_[True, line[1:] != line[:-1]]]; q = p.X[line]; X = placed[name][line]; n = N_[line]; t = unit(np.gradient(q, axis=0)); t = np.c_[-t[:, 1], t[:, 0]]; m = len(line)
                t *= 1 if (np.abs(inside.query(q + 3*t)[0]) < np.abs(inside.query(q - 3*t)[0])).mean() > .5 else -1; to = q + WIDE*t; far, near = inside.query(to); to = np.where((far > 3)[:, None], pool[near], to)   # at a sharp corner the way in ends inside the piece too
                under = [bary(p, v)[:2] for v in to]; Y = np.stack([s @ placed[name][i] for i, s in under]); ny = unit(np.stack([s @ N_[i] for i, s in under])); inw = Y - X; inw = unit(inw - n*(inw*n).sum(1)[:, None])
                own = [o[i[np.argmax(s)]] for i, s in under]; mix = [weigh(Z['b'][o[i]], Z['w'][o[i]]*s[:, None]) for i, s in under]; same = lambda i: len(set(lift[o[i]] < -.99)) == 1
                c = dict(uv=q, piece=NUMBER[k], d=30., free=.3, along=np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))], part=part_of(k)); low = dict(c, part=LINEN) if k == 'turn' else c   # the page keeps the outer turn 3 mm farther from the arm than the linen: what goes back under it is linen, or it comes through
                edge = dict(b=Z['b'][o[line]], w=Z['w'][o[line]], shape=shape[o[line]], lift=lift[o[line]]); deep = dict(b=np.stack([v[0] for v in mix]), w=np.stack([v[1] for v in mix]), shape=np.stack([s @ shape[o[i]] if same(i) else shape[a] for (i, s), a in zip(under, own)]), lift=np.array([s @ lift[o[i]] if same(i) else lift[a] for (i, s), a in zip(under, own)]))
                none = np.zeros((0, 3), int); out.add(none, garment, pos=X, nor=unit(-inw + .25*n), **c, **edge); out.add(none, garment, pos=X - n*thick + inw*.6, nor=unit(-inw - .8*n), **low, **edge); out.add(none, garment, pos=Y - ny*(thick + 1), nor=-ny, **low, **deep)
                j = np.arange(m - 1); a = out.n - 3*m; out.lips.append((a, i0 + line)); quads = np.concatenate([np.stack([np.stack([u + j, u + j + 1, v + j], 1), np.stack([u + j + 1, v + j + 1, v + j], 1)]).reshape(-1, 3) for u, v in ((a, a + m), (a + m, a + 2*m))]); P = np.concatenate(out.v['pos']); F = np.concatenate(out.v['nor']); w = np.cross(P[quads[:, 1]] - P[quads[:, 0]], P[quads[:, 2]] - P[quads[:, 0]]); wrong = (w*F[quads].sum(1)).sum(1) < 0; quads[wrong] = quads[wrong][:, ::-1]; out.T.append(quads); out.garment.append(np.full(len(quads), garment))
    if kind == 'shirt':   # above the top button one half of the placket lies over the other: the slit is closed
        q = [at['front' + s] + np.array(S['pieces']['front' + s].at['open']) for s in 'RL']; r, l = [i[np.argsort(-np.concatenate(out.v['pos'])[i, 1])] for i in q]; m = len(r) - 1; j = np.arange(m); P = np.concatenate(out.v['pos']); quads = np.concatenate([np.stack([r[j], l[j], r[j+1]], 1), np.stack([l[j], l[j+1], r[j+1]], 1)]); w = np.cross(P[quads[:, 1]] - P[quads[:, 0]], P[quads[:, 2]] - P[quads[:, 0]]); quads = quads[:, ::-1] if w[:, 0].sum() < 0 else quads; ok = (quads[:, 0] != quads[:, 1]); out.T.append(quads[ok]); out.garment.append(np.full(ok.sum(), garment))
    return S, x, N, Z, shape
def small(out, S, x, N, Z, shape, name, q, garment, part, pts, tris, uv, piece=0):
    """A small stiff thing sewn on at the flat place q of a piece. pts: across, along, height (mm)."""
    p = S['pieces'][name]; o = S['own'][name]; t, s, k = bary(p, np.array(q, float)); I = o[t]; at = s @ x[I]; n = unit(s @ N[0][I]); E = np.stack([p.X[t[1]] - p.X[t[0]], p.X[t[2]] - p.X[t[0]]], 1); F = np.stack([x[I[1]] - x[I[0]], x[I[2]] - x[I[0]]], 1) @ np.linalg.inv(E); a = unit(F[:, 0] - n*(F[:, 0] @ n)); b = np.cross(n, a); b *= np.sign(b @ F[:, 1])
    P = at + pts[:, :1]*a + pts[:, 1:2]*b + pts[:, 2:]*n; f = np.zeros_like(P); w = np.cross(P[tris[:, 1]] - P[tris[:, 0]], P[tris[:, 2]] - P[tris[:, 0]]); flip = (w @ n).sum() < 0; tris = tris[:, ::-1] if flip else tris; w = -w if flip else w
    for c in range(3): np.add.at(f, tris[:, c], w)
    j = I[np.argmax(s)]; out.add(tris, garment, pos=P, nor=unit(f), uv=uv, piece=piece, d=30., free=50., part=part, b=np.broadcast_to(Z['b'][j], (len(P), 6)), w=np.broadcast_to(Z['w'][j], (len(P), 6)), shape=np.broadcast_to(shape[j], (len(P), 18)), lift=np.full(len(P), Z['lift'][j] if 'lift' in Z else 0.))
def button(r=5.4, m=12):
    a = np.arange(m)*2*np.pi/m; ring = lambda q, h: np.c_[q*np.cos(a), q*np.sin(a), np.full(m, h)]; P = np.r_[ring(r, .4), ring(r, 1.9), ring(r*.80, 2.5), ring(r*.66, 1.9), [[0, 0, 1.9]]]; T = []
    for i in range(3):
        for j in range(m): u, v = i*m + j, i*m + (j+1) % m; T += [(u, v, u + m), (v, v + m, u + m)]
    return P, np.array(T + [(3*m + j, 3*m + (j+1) % m, 4*m) for j in range(m)])
def loop():
    P = np.array([(a, b, max(0, h - (1.4 if abs(a) > 5 else 0))) for b, h in ((-4, .8), (1, 1.8), (12, 2.6), (28, 2.6), (39, 1.9), (44, .8)) for a in (-5.6, -4.6, 4.6, 5.6)]); T = []
    for i in range(5):
        for j in range(3): u = 4*i + j; T += [(u, u + 1, u + 4), (u + 1, u + 5, u + 4)]
    return P, np.array(T)
def shade(pos, nor, D, lo, far=130.):
    """How much of the sky a place sees, 0 to 1: steps along 26 ways in a grid of distances."""
    k = np.arange(26) + .5; ph = np.arccos(1 - k/26*.94); th = np.pi*(1 + 5**.5)*k; V = np.c_[np.cos(th)*np.sin(ph), np.sin(th)*np.sin(ph), np.cos(ph)]; h = np.where(np.abs(nor[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]]); a = unit(np.cross(h, nor)); b = np.cross(nor, a); s = np.zeros(len(pos)); all_ = V[:, 2].sum()
    for v in V:
        w = a*v[0] + b*v[1] + nor*v[2]; o = np.ones(len(pos)); t = 10.
        while t < far: d = sample_all(D, lo, pos + nor*3 + w*t); o = np.minimum(o, np.clip(.25 + d/(.42*t), 0, 1)); t *= 1.35
        s += o*v[2]
    return s/all_
def main():
    out = Out(); S, x, N, Z, sh = cloth(out, 'shirt', 0, lambda k: INNER if k == 'turn' else LINEN, SEAMS, FREE); P, T = button()
    for y in (1322, 1236, 1150, 1064, 978, 892): small(out, S, x, N, Z, sh, 'frontL', (.4, y), 0, HORN, P, T, P[:, :2])
    J, jx, jN, jZ, jh = cloth(out, 'jeans', 1, lambda k: DENIM, JSEAMS, JFREE); P, T = loop(); sg = dict(R=-1, L=1)
    for name, q in [('band' + s, (sg[s]*c, 20)) for s in 'RL' for c in (98, 262)] + [('bandL', (486, 20))]: small(out, J, jx, jN, jZ, jh, name, q, 1, DENIM, P - [0, 20, 0], T, P[:, :2], 3)
    B = np.load(W + '/boot.npz'); k = ease(75, 125, B['P'][:, 1]); inside = (B['kind'] == 0) & ((B['N']*(B['P'] - [B['P'][:, 0].mean(), 0, B['P'][:, 2].mean()])).sum(1) < 0) & (B['P'][:, 1] > 118)
    for s, b in ((1, 11), (-1, 14)):
        f = [1, 1, s]; b6 = np.zeros((len(k), 6), int); b6[:, 0], b6[:, 1] = b + 1, b; w6 = np.zeros((len(k), 6)); w6[:, 0], w6[:, 1] = 1 - k, k; out.add(B['T'][:, ::s], 2, pos=B['P']*f, nor=B['N']*f, uv=B['P'][:, :2], d=B['P'][:, 2], free=50., part=np.where(B['kind'] == 0, LEATHER, SOLE), b=b6, w=w6)
    v = {k: np.concatenate(a) for k, a in out.v.items()}; v['d'] = np.minimum(v['d'], 25); v['along'] = np.where((v['d'] > 20) & (v['free'] > 20), 0, v['along']);   # far from an edge nothing asks for them
    T = np.concatenate(out.T); garment = np.concatenate(out.garment); of = np.zeros(out.n, int); of[T.ravel()] = np.repeat(garment, 3)
    _, lo, tr, ar = way('rest', 16); bx, bT = boots(way('rest', 16)[0]); body = np.minimum(tr, ar); y = lo[1] + 5*np.arange(body.shape[1]); floor = np.broadcast_to(y[None, :, None], body.shape); legs = np.minimum(over(over(body, lo, jx, J['T']), lo, bx, bT), floor); whole = over(legs, lo, x, S['T']); ao = np.ones(out.n)
    for g, D in ((0, whole), (1, legs), (2, legs)): q = of == g; ao[q] = shade(v['pos'][q], v['nor'][q], D.astype(np.float32), lo)
    for a, src in out.lips:   # the narrow edge sees as much light as the cloth beside it: in the grid of 5 mm it lies in the cloth, and it came out black
        for k, q in enumerate((.95, .75, .5)): i = a + k*len(src) + np.arange(len(src)); ao[i] = np.maximum(ao[i], q*ao[src])
    near = over(over(tr, lo, jx, J['T']), lo, bx, bT); room = np.where((of == 0) & ~np.isin(v['piece'], [3, 4]), np.clip(.75*sample_all(near.astype(np.float32), lo, v['pos']) - np.where(np.abs(v['pos'][:, 1] - 1025) < 40, 7, 3), 0, 120), 0)   # how far the loose shirt can give way before it lies on the jeans or on her; a quarter is kept for legs that move, and more for the belt loops
    print('shade: 5, 50, 95 %%: %s' % np.percentile(ao, [5, 50, 95]).round(2))
    # the lower edge of the loose shirt round the body, for what is hidden under it
    hem = np.concatenate([x[S['own'][n + s][S['pieces'][n + s].at['hem']]] for n in ('front', 'back') for s in 'RL']); m = 48; turn = ((np.arctan2(hem[:, 2], hem[:, 0])/np.pi + 1)*m/2).astype(int) % m; line = np.array([hem[turn == i, 1].max() if (turn == i).any() else np.nan for i in range(m)]); ok = ~np.isnan(line); line = np.interp(np.arange(m), np.arange(m)[ok], line[ok], period=m)
    print('points', out.n, 'triangles', len(T), 'by garment', np.bincount(garment), 'tail', line.min().round(), line.max().round()); L = lambda a, r: np.round(np.asarray(a, float), r).ravel().tolist()
    ring = list(range(17, 23)); keys = dict(bones=ring, left=7, of=[np.round(way(w, int(i))[0][ring], 4).ravel().tolist() for w, i in (q.split('@') for q in (*ROW, 'sides90@14'))])   # the bones of the right arm in the poses of its shapes, for the normals
    json.dump(dict(n=out.n, keys=keys, pos=L(v['pos'], 3), nor=L(v['nor'], 4), uv=L(v['uv'], 2), piece=v['piece'].astype(int).tolist(), d=L(v['d'], 2), free=L(v['free'], 1), along=L(v['along'], 1), shade=L(ao, 3), part=v['part'].astype(int).tolist(), shape=L(v['shape'], 2), lift=L(v['lift'], 3), room=L(room, 0), bone=v['b'].astype(int).ravel().tolist(), wt=L(v['w'], 5), index=T.ravel().tolist(), garment=garment.tolist(), tail=L(line, 1)), open(W + '/outfit.json', 'w'))
    col = np.array([(1, 1, 1)]*7 + [(.80, .70, .50), (.86, .77, .58), (.3, .15, .08), (.16, .20, .34), (.6, .35, .2), (.42, .25, .14), (.12, .1, .09), (.2, .1, .05)])[v['part'].astype(int)]*(.35 + .65*ao[:, None]); parts = [(v['pos'], T, col)]
    view.picture(parts, W + '/outfit.png', yaws=(25, 90, 155), centre=(0, 760, 0), half=800, size=1100, wide=.62, pitch=8); view.picture(parts, W + '/outfit-top.png', yaws=(10, 200), centre=(0, 1330, 0), half=230, size=900, wide=1.1, pitch=30)
if __name__ == '__main__': main()
