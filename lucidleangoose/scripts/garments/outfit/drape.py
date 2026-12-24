"""Drapes the orchard outfit on her stored form: python3 drape.py <work folder> <jeans|shirt> <movement> [movement ...]. Before: ways.mjs in the same folder. Writes <garment>-<movement>.npy (places, mm) and the pattern <garment>.npz.
rest: from the start pose, where the pieces are sewn together; every other movement starts from the result of the pose it comes from (FROM)."""
import sys, os, json, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from patterns import SLEEVE, shirt, jeans, sew
from cloth import Garment, material, run, pairs, sample
from forms import grids, only, onto
import view
W = sys.argv[1] if __name__ == '__main__' else None
FROM = {'arms160': 'arms90', 'elbows120': 'elbows60'}
LINEN = material(165, 9000, 6500, float(os.environ.get('BIAS', 700)), float(os.environ.get('BEND', 1.1e-5)), 2.5); DENIM = material(420, 14000, 2600, 1800, 2.6e-4, 3.0)
SLOW = 700.   # the form goes at most so fast, mm/s; cloth that has to go faster than its own limit stays behind and comes through the form
def way(name, i):
    """Bones and grids of one step; the grids stay in the folder."""
    f = '%s/way-%s-%d.json' % (W, name, i); J = json.load(open(f)); c = f[:-4] + 'npz'
    if not os.path.exists(c) or os.path.getmtime(c) < os.path.getmtime(f): lo, h, a, b = grids(J['shapes']); small = lambda g: np.round(np.clip(g, -30, 30)*1000).astype(np.int16); np.savez_compressed(c, lo=lo, trunk=small(a), arms=small(b))   # 30 mm on each side are enough
    Z = np.load(c); return np.array(J['M']).reshape(-1, 3, 4), Z['lo'].astype(float), Z['trunk'].astype(np.float32)/1000, Z['arms'].astype(np.float32)/1000
def same(ways):
    """The grids of a movement on one common block."""
    lo = np.min([w[1] for w in ways], 0); hi = np.max([w[1] + 5*(np.array(w[2].shape) - 1) for w in ways], 0); n = np.round((hi - lo)/5).astype(int) + 1; out = []
    for M, l, a, b in ways:
        o = np.round((l - lo)/5).astype(int); r = []
        for g in (a, b): q = np.full(n, 30., np.float32); q[tuple(slice(o[k], o[k] + g.shape[k]) for k in range(3))] = g; r.append(q)
        out.append((M, r))
    return lo, out
def put(M, bone, wt, x): return np.einsum('nk,nkij,nj->ni', wt, M[bone][:, :, :, :3], x) + np.einsum('nk,nki->ni', wt, M[bone][:, :, :, 3])*1000
def back(M, bone, wt, y):
    A = np.einsum('nk,nkij->nij', wt, M[bone][:, :, :, :3]); t = np.einsum('nk,nki->ni', wt, M[bone][:, :, :, 3])*1000; return np.linalg.solve(A, (y - t)[:, :, None])[:, :, 0]
def carried():
    """Bones of a point of the garment: those of the nearest point of the present clothes, made smooth."""
    m = json.load(open(W + '/mesh.json')); part = np.array(m['part']); return np.array(m['pos']).reshape(-1, 3)*1000, np.array(m['bone']).reshape(-1, 6), np.array(m['wt']).reshape(-1, 6), part
def report(G, x, name):
    u, v, s = G.strain(x); print('%-14s weft %+.1f/%+.1f/%+.1f %%  warp %+.1f/%+.1f/%+.1f %%  bias %.1f %% (1, 50, 99 %%)' % (name, *(100*np.percentile(u, [1, 50, 99])), *(100*np.percentile(v, [1, 50, 99])), 100*np.percentile(np.abs(s), 99)), flush=True)
# ---------- first places of the pieces
def across(edges, names, y):
    """x of an edge of a piece at each height."""
    l = np.concatenate([edges[k] for k in names]); o = np.argsort(l[:, 1]); return np.interp(y, l[o, 1], l[o, 0])
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
ease = lambda a, b, x: (lambda t: t*t*(3 - 2*t))(np.clip((x - a)/(b - a), 0, 1))
def first_jeans(S):
    x = np.zeros((S['n'], 3)); c = np.zeros(S['n'])
    for name, p in S['pieces'].items():
        y = p.X[:, 1]; s = 1 if name[-1] == 'R' else -1; e = dict(p.edges)
        if name[:4] == 'band': f = np.abs(p.X[:, 0])/480*np.pi; X = np.c_[8 + 142*np.cos(f), 1008 + y, s*180*np.sin(f)]
        else:
            front = name[:5] == 'front'; k = 1 if front else -1; a = across(e, ['middle', 'inner'], y); b = across(e, ['side'], y); t = np.clip((p.X[:, 0] - a)/(b - a), 0, 1)
            f = t*np.pi/2; rx = 140. if front else 175.; up = np.c_[k*rx*np.cos(f), y, 188*np.sin(f)]; w = ease(400, 760, y); f = (t - .5)*np.pi*.98
            low = np.c_[k*(68 + 45*w)*np.cos(f) - 6 + 10*w, y, 86 + 4*w + (62 + 26*w)*np.sin(f)]; h = ease(765, 850, y)[:, None]; X = (up*h + low*(1 - h))*[1, 1, s]
        np.add.at(x, S['own'][name], X); np.add.at(c, S['own'][name], 1)
    return x/c[:, None]
def first_shirt(S, M, G, low):
    x = np.zeros((S['n'], 3)); c = np.zeros(S['n'])
    for name, p in S['pieces'].items():
        y = p.X[:, 1]; s = 1 if name[-1] == 'R' else -1
        if name[:5] in ('stand', 'leafR', 'leafL'): continue
        if name[:6] == 'sleeve' or name[:4] == 'turn':
            t = name[:4] == 'turn'; r = np.interp(y, [984, 1101, 1256], [50, 58, 66]) if not t else 54 + 5*ease(0, 12, y); f = s*p.X[:, 0]/(np.interp(y, [984, 1080, 1256, 1396], [SLEEVE[2], SLEEVE[1], SLEEVE[0], SLEEVE[0]]) if not t else SLEEVE[2] + 4 + 9*y/55)*np.pi; y = y + 984 if t else y; ax = np.c_[np.interp(y, [864, 1101, 1379], [-18, -21, -12]), y, np.interp(y, [864, 1101, 1379], [235, 225, 196])]
            X = (ax + np.c_[r*np.sin(f), 0*f, r*np.cos(f)])*[1, 1, s]; k = ease(1062, 1140, y)[:, None]; lo, up = [(M[b][:, :3] @ X.T).T + 1000*M[b][:, 3] for b in ((3, 2) if s > 0 else (9, 8))]; X = lo*(1 - k) + up*k
        else:
            u = np.abs(p.X[:, 0]) if name[:4] != 'back' else np.maximum(p.X[:, 0]*s + 26, 0)*.92; f = u/280*np.pi/2; front = name[:5] == 'front'; h = np.interp(y, [770, 900, 1100, 1250, 1370, 1424, 1480], [150, 150, 140, 150, 110, 62, 30] if front else [185, 190, 150, 140, 140, 125, 100]); high = y > 1380
            X = np.c_[(1 if front else -1)*h*np.cos(f) - 20*high, y + 14*high, s*204*np.sin(f)]
            if front: X[:, 2] += s*24*ease(1336, 1390, y)*(1 - ease(5, 75, np.abs(p.X[:, 0])))   # the neck is open
        np.add.at(x, S['own'][name], X); np.add.at(c, S['own'][name], 1)
    x /= np.maximum(c, 1)[:, None]
    for s in 'RL':   # the collar stands on the seam of the neck; the leaf goes out and down
        a, b = S['pieces']['stand' + s], S['pieces']['leaf' + s]; o = S['own']['stand' + s]; e = a.at['low1'] + a.at['low2'] if a.X[a.at['low1'][0], 0]**2 < 1 else a.at['low2'] + a.at['low1']; e = sorted(set(e), key=lambda i: abs(a.X[i, 0])); u = np.abs(a.X[e, 0]); B = x[o[e]]; at = lambda t: np.stack([np.interp(t, u, B[:, k]) for k in range(3)], 1)
        cen = np.array([-15., 0, 0]); rad = lambda q: unit((q - cen)*[1, 0, 1]); t = np.abs(a.X[:, 0]); q = at(t); d = a.X[:, 1] - np.interp(t, u, a.X[e, 1]); y0 = q - rad(q)*(d*.25)[:, None]; y0[:, 1] += d; new = np.setdiff1d(np.arange(len(o)), e); x[o[new]] = y0[new]
        f = b.at['fold']; g = b.X[f]; top = x[S['own']['leaf' + s][f]]; k = np.argsort(np.abs(g[:, 0])); from scipy.spatial import cKDTree; dist, near = cKDTree(np.concatenate([g[k][:-1] + (g[k][1:] - g[k][:-1])*w for w in np.arange(0, 1, .1)])).query(b.X); near = np.minimum(near % (len(k) - 1), len(k) - 1); q = top[k][near]; o = S['own']['leaf' + s]
        new = np.setdiff1d(np.arange(len(o)), f); X = q + rad(q)*6; g = lambda p: unit(np.stack([sample_all(G, low, p + e) - sample_all(G, low, p - e) for e in 4*np.eye(3)], 1)); left = dist.copy()
        for _ in range(40):   # down along the form, 9 mm from it, as far as the leaf is deep
            n = g(X); t = unit([0, -1, 0] + n*n[:, 1:2]); h = np.minimum(left, 2.)[:, None]; X += t*h; left -= h[:, 0]; X += g(X)*np.maximum(10 - sample_all(G, low, X), 0)[:, None]*.5
        x[o[new]] = X[new]
    return x
def near_edge(S, names):
    """Distance in the pattern to the named edges, for each point of the garment."""
    from scipy.spatial import cKDTree; from patterns import cut; d = np.full(S['n'], 1e9)
    for n, ks in names:
        p = S['pieces'][n]; e = dict(p.edges)
        for k in ks: np.minimum.at(d, S['own'][n], cKDTree(cut(e[k], 200)).query(p.X)[0])
    return d
def make(kind):
    P, seams, a = (shirt if kind == 'shirt' else jeans)(); S = sew(P, seams, a); T = S['T']; name = np.array(S['names'])[S['piece']]; stiff = np.ones(len(T)); dense = np.ones(len(T)); yc = S['flat'][:, :, 1].mean(1); xc = np.abs(S['flat'][:, :, 0]).mean(1); of = lambda k: np.char.startswith(name, k)
    if kind == 'shirt':   # the turns of the sleeve, the placket and the yoke: several layers; the seam of the collar
        b = of('yoke'); stiff[b] *= 5; dense[b] *= 2; b = of('stand'); stiff[b] *= 60; dense[b] *= 3; b = of('leaf'); stiff[b] *= 22; dense[b] *= 2.5; b = of('turn'); stiff[b] *= 9; dense[b] *= 2.5; b = of('sleeve') & (yc < 984 + 50); stiff[b] *= 12; b = of('front') & (xc < 17); stiff[b] *= 6; dense[b] *= 2.5; b = near_edge(S, [(p + s, ['hem']) for p in ('front', 'back') for s in 'RL'])[T].min(1) < 6; stiff[b] *= 3; dense[b] *= 3   # the hem has three layers, and their weight pulls the cloth straight down
        d = near_edge(S, [('front' + s, ['neck', 'open']) for s in 'RL'] + [('yoke' + s, ['neck']) for s in 'RL']); stiff[d[T].min(1) < 6] *= 40
    else: b = of('band'); stiff[b] *= 12; dense[b] *= 3; stiff[(yc < 74 + 14) & ~b] *= 8
    # Washed cloth is not even: it is a little longer in some places, and the threads of the seams have shrunk. The small folds beside the seams come from this.
    c = S['flat'].mean(1) + 517.*S['piece'][:, None]; big = .5 if kind == 'jeans' else 1.; grow = np.stack([noise(c/38 + k) for k in (0., 40.3)], 1)*.016*big; sewn = near_edge(S, SEWN[kind]); q = sewn[T].min(1); grow -= ((.022 if kind == 'shirt' else .012)*np.exp(-(q/7)**2))[:, None]
    fold = np.array([[(a, b) in S['folds'] or (b, a) in S['folds'] for b in S['names']] for a in S['names']]); p = S['piece']
    return S, Garment(S['n'], T, S['flat'], LINEN if kind == 'shirt' else DENIM, stiff, dense, grow, lambda t, u: fold[p[t], p[u]])
SEWN = dict(shirt=[(p + s, e) for s in 'RL' for p, e in (('front', ['side', 'arm', 'middle', 'open', 'hem']), ('back', ['side', 'yoke', 'arm', 'hem']), ('yoke', ['shoulder1', 'shoulder2', 'shoulder3']), ('sleeve', ['under1', 'under2']), ('turn', ['side1', 'side2', 'top']))], jeans=[(p + s, ['side', 'inner', 'middle', 'foot']) for s in 'RL' for p in ('front', 'back')])
def noise(p):
    """Smooth random numbers, -1 to 1."""
    i = np.floor(p).astype(np.int64); f = p - i; f = f*f*(3 - 2*f); h = lambda a, b: (np.sin((a*127.1 + b*311.7))*43758.5453) % 1*2 - 1; a, b = i.T; u, v = f.T; return (h(a, b)*(1-u) + h(a+1, b)*u)*(1-v) + (h(a, b+1)*(1-u) + h(a+1, b+1)*u)*v
def layers(kind, S):
    """How much farther off each grid holds each point: column 0 trunk with legs, 1 arms; -1: not at all."""
    n = S['n']; L = np.full((n, 2), -1.)
    if kind == 'jeans': L[:, 0] = 0; return L
    sleeve = np.zeros(n, bool); body = np.zeros(n, bool)
    for k, o in S['own'].items(): (sleeve if k[:6] == 'sleeve' or k[:4] == 'turn' else body)[o] = True
    d = near_edge(S, [(p + s, ['arm']) for p in ('front', 'yoke', 'back') for s in 'RL'] + [('sleeve' + s, ['capF', 'capY', 'capB']) for s in 'RL']); far = ease(15, 70, d)
    L[:, 0] = np.where(sleeve & ~body, 5*far, 0); L[:, 1] = np.where(sleeve, 0, 9*far)
    for s in 'RL': p = S['pieces']['leaf' + s]; o = S['own']['leaf' + s]; q = np.setdiff1d(np.arange(len(o)), p.at['fold']); L[o[q], 0] = 7.   # the leaf lies on the stand and on the shirt
    return L
def over(grid, lo, x, T, thick=2.):
    """The grid with a garment on the form: a second layer lies on that."""
    from scipy.spatial import cKDTree; P = [x]
    for u, v in ((1/3, 1/3), (.5, 0), (0, .5), (.5, .5), (1/6, 1/6), (2/3, 1/6), (1/6, 2/3)): P.append(x[T[:, 0]]*(1-u-v) + x[T[:, 1]]*u + x[T[:, 2]]*v)
    n = grid.shape; I = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3); q = lo + 5*I; b = ((q > x.min(0) - 30) & (q < x.max(0) + 30)).all(1) & (np.abs(grid.ravel()) < 70); d = cKDTree(np.concatenate(P)).query(q[b], distance_upper_bound=40)[0]; g = grid.ravel().copy(); g[b] = np.minimum(g[b], np.minimum(d, 40) - thick); return g.reshape(n).astype(np.float32)
def sample_all(g, lo, p):
    from scipy.ndimage import map_coordinates; return map_coordinates(g, ((p - lo)/5).T, order=1, mode='nearest')
def boots(M):
    """Both boots in a pose, as the app puts them: foot and shin."""
    B = np.load(W + '/boot.npz'); P, T = B['P'], B['T']; k = ease(75, 125, P[:, 1])[:, None]; X = []
    for s, b in ((1, 11), (-1, 14)): p = P*[1, 1, s]; f, q = [(M[c][:, :3] @ p.T).T + 1000*M[c][:, 3] for c in (b + 1, b)]; X.append(f*(1 - k) + q*k)
    return np.concatenate(X), np.concatenate([T, T[:, ::-1] + len(P)])
MU = float(os.environ.get('MU', .35))
def move(G, S, kind, x, v, lo, A, B, shift, L, dt, steps, g=9810., mu=MU, warm=.999, thick=None, pin=None, pinned=None, drag=1500.):
    n = len(x); every = 25; m = max(1, steps//every); gap = 5.5 if kind == 'shirt' else 6.5; pinned = np.zeros((n, 3)) if pinned is None else pinned; pin = x if pin is None else pin; at = lambda t: A if A is B else [p + (q - p)*np.float32(t) for p, q in zip(A, B)]
    for i in range(m): run(x, v, G.w, G.T, G.D, G.area, G.mat['k'], G.orderT, G.H, G.Hw, G.Hk, G.orderH, tuple(at(i/m)), tuple(at((i + 1)/m)), L, shift/m, lo, 5., G.mat['thick'] if thick is None else thick, np.full(n, float(mu)), drag, dt, every, g, pin + shift*((i + 1)/m - 1), pinned, pairs(x, S['T'], 11.), gap, warm)
COLOUR = dict(shirt=(.80, .70, .50), jeans=(.16, .20, .34))
def main(kind, name):
    from scipy.spatial import cKDTree
    S, G = make(kind); n = S['n']; dt = 1/1500; count = 0
    while os.path.exists('%s/way-%s-%d.json' % (W, name, count)): count += 1
    ways = [way(name, i) for i in range(count)]; lo, F = same(ways); L = layers(kind, S); v = np.zeros((n, 3)); t0 = time.time(); see = dict(centre=(0, 1130 if kind == "shirt" else 550, 0), half=370 if kind == "shirt" else 560)
    if kind == 'shirt':   # it lies on the jeans of the same movement
        J, _ = make('jeans'); f = '%s/jeans-%s-steps.npy' % (W, name); jx = np.load(f) if os.path.exists(f) else np.load(W + '/jeans-rest.npy')[None];   # arms do not move the jeans
        if len(jx) == 1: one = over(np.full(F[0][1][0].shape, 30., np.float32), lo, jx[0], J['T']); F = [(M, [np.minimum(g[0], one), g[1]]) for M, g in F]
        else: F = [(M, [over(g[0], lo, jx[min(i, len(jx) - 1)], J['T']), g[1]]) for i, (M, g) in enumerate(F)]
    else: F = [(M, [over(g[0], lo, *boots(M), 1.), g[1]]) for M, g in F]   # the legs of the jeans fall on the boots
    zero = np.zeros((n, 3)); steps = []; to = lambda M: put(M, b, w, r0)
    if name == 'rest':
        x = first_jeans(S) if kind == 'jeans' else first_shirt(S, F[0][0], F[0][1][0], lo); view.picture([(x, S['T'], COLOUR[kind])], '%s/%s-first.png' % (W, kind), **see)
        hold = np.zeros((n, 3)); pin = x.copy()
        if kind == 'jeans': hold[np.r_[S['own']['bandR'], S['own']['bandL']], 1] = .3   # the band keeps its height, and the legs hang from it
        for g, k in ((0, 24), (3000, 16)): move(G, S, kind, x, v, lo, F[0][1], F[0][1], zero, L, dt/3, 25*k, g=g, mu=0., warm=.97, drag=700., pin=pin, pinned=hold); report(G, x, 'sewn')
        move(G, S, kind, x, v, lo, F[0][1], F[0][1], zero, L, dt, 900, warm=.995, mu=.05 if kind == 'jeans' else .35, pin=pin, pinned=hold); report(G, x, 'start pose'); view.picture([(x, S['T'], COLOUR[kind])], '%s/%s-start.png' % (W, kind), **see)
        if os.environ.get('START'): np.save('%s/%s-start.npy' % (W, kind), x); return
        P, bone, wt, part = carried(); use = np.isin(part, [2] if kind == 'shirt' else [3, 4]); P, bone, wt = P[use], bone[use], wt[use]
        d, near = cKDTree(put(F[0][0], bone, wt, P)).query(x, k=6); b = bone[near].reshape(n, -1); w = (wt[near]/((d + 5)**2)[:, :, None]).reshape(n, -1); w /= w.sum(1)[:, None]; np.savez('%s/%s.npz' % (W, kind), b=b, w=w)
    else: x = np.load('%s/%s-%s.npy' % (W, kind, FROM.get(name, 'rest'))); Z = np.load('%s/%s.npz' % (W, kind)); b, w = Z['b'], Z['w']
    r = back(F[0][0], b, w, x); r0 = r.copy(); steps.append(x.copy()); hold = np.zeros((n, 3))
    if kind == 'jeans': hold[np.r_[S['own']['bandR'], S['own']['bandL']]] = .3   # the band stays at its place on the body
    if kind == 'shirt' and name[:4] in ('arms', 'side'):   # Away from the armholes the page moves the shirt with the chest and one number for each arm (raised in weights.py). The cloth beside them is draped with that as its edge.
        import weights as rule; x0 = np.load(W + '/shirt-rest.npy'); share, _, trunk, far = rule.parts(S, x0); hold[:] = .3*(trunk*np.maximum(ease(95, 140, far), ease(rule.EDGE + 40, rule.EDGE, x0[:, 1])))[:, None]; to = lambda M: put(M, np.full((n, 1), 1), np.ones((n, 1)), rule.raised(x0, share, M))
    for i in range(1, count):
        a, c = put(F[i-1][0], b, w, r), put(F[i][0], b, w, r); far = np.linalg.norm(c - a, axis=1).max(); move(G, S, kind, x, v, lo, F[i-1][1], F[i][1], c - a, L, dt, 25*max(3, int(np.ceil(far/SLOW/dt/25))), warm=.997, pin=to(F[i][0]), pinned=hold); steps.append(x.copy()); r = back(F[i][0], b, w, x)
    report(G, x, name + ' moved')
    for k in range(3): move(G, S, kind, x, v, lo, F[-1][1], F[-1][1], zero, L, dt, 600, warm=.996 if k < 2 else .99, pin=to(F[-1][0]), pinned=hold); report(G, x, name + ' still'); print('   speed %.1f mm/s' % np.linalg.norm(v, axis=1).mean(), '%.0f s' % (time.time() - t0), flush=True)
    steps.append(x.copy()); np.save('%s/%s-%s.npy' % (W, kind, name), x); np.save('%s/%s-%s-steps.npy' % (W, kind, name), np.array(steps))
    view.picture([(x, S['T'], COLOUR[kind])] + ([(jx[-1], J['T'], COLOUR['jeans'])] if kind == 'shirt' else [(*boots(F[-1][0]), (.42, .25, .14))]), '%s/%s-%s.png' % (W, kind, name), yaws=(0, 60, 180), **see)
if __name__ == '__main__':
    for name in sys.argv[3:]: main(sys.argv[2], name)
