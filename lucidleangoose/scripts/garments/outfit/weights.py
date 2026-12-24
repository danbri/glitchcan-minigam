"""Bone weights for a draped garment: python3 weights.py <work folder> <jeans|shirt> <movement,movement,...>. The bones of the present clothes near each point may move it; the weights are those that come nearest to the drapes of the movements
(least squares, not negative, sum 1), smooth over the cloth, at most six bones. Also six shapes for raised arms, bent elbows, hips and knees: what the bones cannot do (drives). Two neighbours of a row are mixed, never more. Writes <garment>-weights.npz (b, w, shape) and tells how far the bones miss the drapes and how much cloth is inside the body."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import drape
from drape import make, way, same, over, put
from scipy.optimize import nnls
from scipy.spatial import cKDTree
import scipy.sparse as sp
KEEP, SMOOTH, ROUNDS, MOST, BONES = .02, .30, 3, 90., 6   # pull to the first weights and to the neighbours, m; times over the garment; longest way of a shape, mm

def raise_(M, side):
    """How far a raised upper arm pulls the loose shirt up on its side, mm: the same rule as raise() in outfit.js. side: 0 her right arm, 1 her left arm."""
    C, A = M[1][:, :3], M[(2, 8)[side]][:, :3]; e = np.degrees(np.arccos(np.clip((C.T @ A)[1, 1], -1, 1))); return float(np.interp(e, [25, 90, 160], UP))
ARMS = (0, 45, 77, 103, 128, 154)   # the row of an arm that goes up forward, degrees: rest and the five shapes
def drives(M):
    """How much of each of the six shapes, for right and left. 0: of a raised arm, a row of five for forward (ARMS) and the last for 90 degrees to the side. 1: of a leg, a row of hip 45 and 90, the last for the knee at 90 degrees. 2: of an elbow, a row of 60 and 120 degrees
    (washed linen keeps KEPT of the fold when the arm is straight). In a row only the two nearest count. The same rule as drives() in outfit.js."""
    up = np.interp; out = np.zeros((3, 2, 6)); turn = lambda a, b: M[a][:, :3].T @ M[b][:, :3]; row = lambda t: np.maximum(0, 1 - np.abs(t - np.arange(1, 6)))
    for side in (0, 1):
        d = -turn(1, (2, 8)[side])[:, 1]; e = np.degrees(np.arccos(np.clip(-d[1], -1, 1))); q = np.degrees(np.arctan2(d[2]*(1 - 2*side), d[0])); out[0, side, :5] = row(up(e, ARMS, range(6)))*up(abs(q), [25, 85], [1, 0]); out[0, side, 5] = up(e, [0, 90, 160], [0, 1, 0])*up(q, [25, 85, 130, 170], [0, 1, 1, 0])
        d = -turn(0, (10, 13)[side])[:, 1]; e = np.degrees(np.arctan2(d[0], -d[1])); k = np.degrees(np.arccos(np.clip(turn((10, 13)[side], (11, 14)[side])[1, 1], -1, 1))); out[1, side, :5] = row(up(e, [0, 45, 90], [0, 1, 2])); out[1, side, 5] = up(k, [0, 90, 150], [0, 1, 1.3])
        k = np.degrees(np.arccos(np.clip(turn((2, 8)[side], (3, 9)[side])[1, 1], -1, 1))); out[2, side, :5] = row(up(k, [0, 60, 120], [KEPT, 1, 2]))
    return out
def amounts(x, M, kin):
    """How much of each shape at the rest places x. kin: 0 points that go with the arms, 1 with the legs (the jeans, and the shirt below EDGE), 2 with the elbow (the sleeve, more than CUT from the armhole)."""
    D = drives(M); s = np.clip((x[:, 2:] + 60)/120, 0, 1); s = s*s*(3 - 2*s); return D[kin, 1]*(1 - s) + D[kin, 0]*s
def posed(M, b, v, x, shape, kin, rest):
    """The places in a pose. x: the places at rest with what is not a shape. The shapes of the arms stand in the frame of the chest and come after the bones: between arm and chest the mix of two bones gets flat, to a fifth at 154 degrees, and no shape under it can put that right."""
    q = np.einsum('nk,nki->ni', amounts(rest, M, kin), shape); arm = (kin == 0)[:, None]; return put(M, b, v, x + np.where(arm, 0, q)) + np.where(arm, q, 0) @ M[1][:, :3].T
LONG = 1.6   # an edge longer than this times its length in the pattern looks torn
ROW, FEW = ('arms90@7', 'arms90@12', 'arms160@2', 'arms160@6', 'arms160@10'), 1   # the drapes of the row of arm shapes; times that they are made smooth
RISE, UP, SLIDE = (1060, 1300), (0, 30, 50), ((0, 45, 64, 90, 154), (0, 8, 24, 52, 96))   # over these heights the rise of the loose shirt with the arms goes to nothing, mm; the rise at 25, 90 and 160 degrees, mm; the way of the sleeve by the angle of the arm
ROLL = (((0, 45, 77, 103, 128, 154), (0, 28, 20, 48, 62, 78)), ((0, 32, 64, 90), (0, 0, -20, -38))), (((0, 45, 77, 103, 128, 154), (0, 23, 65, 81, 103, 124)), ((0, 32, 64, 90), (0, 0, 16, 22)))   # how far the sleeve rolls round the arm, degrees, by the angle of the arm: right and left, forward and to the side. The two differ, because the cloth sticks and slips
OVAL, CLEAR = 1.17, 5.   # the sleeve round the arm: how much longer than wide; its least distance from the arm, mm
EDGE, CUT, KEPT = 1080., 130., .35   # below this height the shapes of the shirt are those of the legs, mm
def slide_(M, side):
    """How far the sleeve slides up a raised arm, towards the shoulder, mm, and how far it rolls round the arm, degrees (measured on the drapes: the cloth does not turn with the bone): the same rule as slide in outfit.js."""
    d = -(M[1][:, :3].T @ M[(2, 8)[side]][:, :3])[:, 1]; e = np.degrees(np.arccos(np.clip(-d[1], -1, 1))); q = np.degrees(np.arctan2(d[2]*(1 - 2*side), d[0])); f, s = np.interp(abs(q), [25, 85], [1, 0]), np.interp(q, [25, 85, 130, 170], [0, 1, 1, 0]); return float(np.interp(e, *SLIDE)*(f + .4*s)), float(np.interp(e, *ROLL[side][0])*f + np.interp(e, *ROLL[side][1])*s)
def raised(x, lift, M, more=0.):
    """The shirt at rest with what the arms do to all of it. lift: 0 to 1, how much a point of the trunk goes up with the arms; -1 to 0, how much a point of the sleeve slides up the arm and rolls round it. The sleeve is an oval round the arm; where it would go into the arm, it stays CLEAR mm outside, and more for the outer turn. The same rule as pulled in outfit.js."""
    y = x[:, 1]; s = np.where(x[:, 2] < 0, -1., 1.); arm = [slide_(M, 0), slide_(M, 1)]; k = np.maximum(-lift, 0); t = np.radians(np.where(s > 0, arm[0][1], arm[1][1]))*k; e = np.where(s > 0, arm[0][0], arm[1][0])*k; mid = lambda y: 230 - .175*np.maximum(y - 1070, 0)
    u, f = np.abs(x[:, 2]) - mid(y), (x[:, 0] + 19)/OVAL; c, i = np.cos(t), np.sin(t); a, h = u*c - f*i, OVAL*(u*i + f*c) - 12*np.clip(t/.45, 0, 1)*(s > 0); q = y + e; m = np.hypot(h/(37 + CLEAR + more + .2*np.clip(q - 1140, 0, 80)), a/(36 + CLEAR + more + .075*np.maximum(q - 1140, 0)))
    out = 1 + k*np.clip(e/8, 0, 1)*np.maximum(1/np.maximum(m, .2) - 1, 0); sleeve = np.stack([h*out - 19, q, s*(mid(q) + a*out)], 1)
    side = np.clip((x[:, 2] + 120)/240, 0, 1); side = side*side*(3 - 2*side); l = np.maximum(lift, 0)*(raise_(M, 0)*side + raise_(M, 1)*(1 - side)); o = x[:, [0, 2]]/np.linalg.norm(x[:, [0, 2]], axis=1)[:, None]; return np.where(lift[:, None] < 0, sleeve, x + np.stack([.12*l*o[:, 0], l, .12*l*o[:, 1]], 1))
LAP = ('hip90', 'pose-sit', 'pose-crouch', 'pose-knee', 'pick3')   # pick3: a low apple, from pick-ways.mjs
STAND = ('pose-rest', 'pose-twist', 'pose-step', 'pose-reach', 'pose-stand', 'pose-side', 'pose-bend')
def last(name):
    i = 0
    while os.path.exists('%s/way-%s-%d.json' % (W, name, i + 1)): i += 1
    return np.array(json.load(open('%s/way-%s-%d.json' % (W, name, i)))['M']).reshape(-1, 3, 4)
def out_of(under, area, rest, shape, b, v, kin, base, A, names=LAP, room=None, off=6.):
    """A garment comes out of the one that it lies on, as the page draws both, in the poses with bent hips and knees. under(M): points and triangles of that one. The way, smooth over the cloth, goes into the shape that these poses use most; with room: into the place at rest."""
    import view; poses = []; part = lambda q: 100*(q[area] < 0).mean(); n = len(rest)
    for name in names:
        M = last(name); P, T = under(M); u, T = np.unique(T, return_inverse=True); P, T = P[u], T.reshape(-1, 3); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P); [np.add.at(N, T[:, k], f) for k in range(3)]; C = np.concatenate([P, P[T].mean(1)]); N = np.concatenate([N, f]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; poses.append((M, cKDTree(C), C, N))
    for turn in range(25):
        told = []
        for M, tree, C, N in poses:
            p = posed(M, b, v, base(M) + (0 if room is None else room), shape, kin, rest); far, k = tree.query(p, k=4); k = k[np.arange(n), np.argmin(far, 1)]; d = ((p - C[k])*N[k]).sum(1); near = far.min(1) < 45; d = np.where(near, d, 99); told.append(part(d)); q = N[k]*(np.clip(off - d, 0, 45)*area)[:, None]; l = np.linalg.norm(q, axis=1)
            for _ in range(10): q = np.where((l > 0)[:, None], .3*q + .7*(A @ q), A @ q)
            R = np.einsum('nk,nkij->nij', v, M[b][:, :, :, :3]); q = np.linalg.solve(R, q[:, :, None])[:, :, 0]*drape.ease(0, 1, A @ (A @ area.astype(float)))[:, None]; 
            if room is not None: room += .7*q; continue
            w = amounts(rest, M, kin); k = w.argmax(1); w = w[np.arange(n), k]; shape[np.arange(n), k] += q*np.where(w > .5, .7/np.maximum(w, .5), 0)[:, None]
        if turn in (0, 24): print('in the garment under it, %s: %s %%' % (', '.join(names), ' '.join('%.1f' % t for t in told)), flush=True)
    return shape
def hits(o, d, P, T, far=99.):
    """The nearest triangle on each ray (o, d), mm; far when there is none."""
    A = P[T[:, 0]]; e = P[T[:, 1]] - A; f = P[T[:, 2]] - A; out = np.full(len(o), far)
    for i in range(len(o)):
        h = np.cross(d[i], f); q = (e*h).sum(1); q = np.where(np.abs(q) < 1e-9, 1e-9, q); s = o[i] - A; u = (s*h).sum(1)/q; g = np.cross(s, e); v = (g @ d[i])/q; t = (f*g).sum(1)/q; t = t[(u >= 0) & (v >= 0) & (u + v <= 1) & (t > .05)]
        if len(t): out[i] = min(far, t.min())
    return out
def ridge(shirt, T, J, Q, rest, A, step=3., most=36.):
    """When she sits, the jeans fold up to a ridge at the belly, and it can stand above the shirt. There the jeans go down, in the shape of the bent hip, until no point is in front of the shirt. shirt(M): the points of the shirt."""
    shape = Q['shape'].copy(); JT = J['T']; look = np.where((rest[:, 1] > 850) & (rest[:, 0] > 20) & (np.abs(rest[:, 2]) < 150))[0]; n = len(rest); down = np.zeros(n)
    may = drape.ease(800, 860, rest[:, 1])*drape.ease(0, 40, rest[:, 0])
    for turn in range(16):
        told = []; more = np.zeros(n)
        for name in LAP:
            M = last(name); w = amounts(rest, M, Q['kin'])[:, 1]; p = posed(M, Q['b'], Q['w'], rest, shape, Q['kin'], rest) - (down*w)[:, None]*M[0][:, 1]
            s = shirt(M); up = np.repeat(M[0][:, 1][None], len(look), 0); o = hits(p[look], up, s, T); i = hits(p[look], -up, s, T); bad = (o >= 99) & (i < most); told.append(int(bad.sum())); more[look[bad]] = 1
        if turn in (0, 15) or not more.any(): print('jeans in front of the shirt, points, %s: %s; down at most %.0f mm' % (', '.join(LAP), told, down.max()), flush=True)
        if not more.any(): break
        for _ in range(8): more = np.where(more > .99, 1, A @ more)
        down = np.minimum(down + step*more*may, most)
    down *= 1.15; M = last('hip90'); R = np.einsum('nk,nkij->nij', Q['w'], M[Q['b']][:, :, :, :3]); shape[:, 1] += np.linalg.solve(R, (-down[:, None]*M[0][:, 1])[:, :, None])[:, :, 0]; return shape
def parts(S, rest):
    """Of the shirt: what the arms do to each point (lift, see raised); how much a point keeps its place on the chest or on the arm; whether it is on the trunk; the distance to the armhole seam, mm. At that seam lift is 0 on both sides: the points of the two pieces must stay together."""
    n = S['n']; share = np.zeros(n); trunk = np.zeros(n, bool)
    for k, o in S['own'].items():
        if k[:4] in ('fron', 'back'): share[o] = 1 - drape.ease(*RISE, rest[o, 1])
        if k[:4] not in ('slee', 'turn'): trunk[o] = True
    seam = drape.near_edge(S, [(p + s, ['arm']) for p in ('front', 'yoke', 'back') for s in 'RL']) < 3; far = cKDTree(rest[seam]).query(rest)[0]; far[seam] = 0
    return np.where(trunk, share*drape.ease(0, 60, far), np.where(far > CUT, -1, -np.minimum(.97, drape.ease(0, CUT, far)))), np.where(trunk, drape.ease(95, 140, far), drape.ease(30, CUT, far)), trunk, far
def fit(kind, names):
    S, G = make(kind); n = S['n']; T = S['T']; rest = np.load('%s/%s-rest.npy' % (W, kind)); Z = np.load('%s/%s.npz' % (W, kind)); B, C = Z['b'].astype(int), Z['w']; bones = np.unique(B[C > .01]); col = np.full(200, -1); col[bones] = np.arange(len(bones))
    first = np.zeros((n, len(bones))); [np.add.at(first, (np.arange(n), col[B[:, k]]), np.where(col[B[:, k]] >= 0, C[:, k], 0)) for k in range(B.shape[1])]
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); A = sp.coo_matrix((np.ones(2*len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; A = sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(4): first = .5*first + .5*(A @ first)
    first /= first.sum(1)[:, None]; may = first.copy()
    for _ in range(12): may = np.maximum(may, .9*(A @ may))
    X = []; Y = []; U = []; share = np.zeros(n); hold = np.zeros(n)
    if kind == 'shirt': share, hold, trunk, far = parts(S, rest)   # The arms pull the whole shirt up. Bones cannot do this: the page does it with one number for each arm, and the weights are for what is left near the armhole.
    for name in names:   # arms90@7: the drape on the way, after step 7
        word, _, i = name.partition('@'); f = '%s/%s-%s%s.npy' % (W, kind, word, '-steps' if i else '')
        if not os.path.exists(f): continue
        if not i: i = 0; i = max(k for k in range(40) if os.path.exists('%s/way-%s-%d.json' % (W, word, k))); y = np.load(f)
        else: y = np.load(f)[int(i)]
        M, lo, tr, ar = way(word, int(i))
        x = raised(rest, share, M) if kind == 'shirt' else rest
        if name[:4] in ('arms', 'side'): t = hold[:, None]; y = y*(1 - t) + np.where(trunk[:, None], put(M, np.full((n, 1), 1), np.ones((n, 1)), x), sum(first[:, [k]]*((M[b][:, :3] @ x.T).T + 1000*M[b][:, 3]) for k, b in enumerate(bones)))*t
        X.append(np.stack([(M[b][:, :3] @ x.T).T + 1000*M[b][:, 3] for b in bones], 1)); Y.append(y)   # n, bones, 3
        U.append((name, M, lo, tr, ar))
    X = np.stack(X, 1); Y = np.stack(Y, 1); w = first.copy(); mean = first
    for r in range(ROUNDS):
        near = mean if r == 0 else (A @ w); new = np.zeros_like(w)
        for i in range(n):
            k = np.where(may[i] > .004)[0]; k = k[np.argsort(-may[i, k])][:14]; a = X[i][:, k].transpose(0, 2, 1).reshape(-1, len(k))/1000; b = Y[i].reshape(-1)/1000; q = np.eye(len(k)); s = SMOOTH if r else KEEP*4
            a = np.concatenate([a, KEEP*q, s*q, np.full((1, len(k)), 30.)]); b = np.concatenate([b, KEEP*first[i, k], s*near[i, k], [30.]]); new[i, k] = nnls(a, b)[0]
        w = new/new.sum(1)[:, None]
    for _ in range(2): w = .5*w + .5*(A @ w)
    o = np.argsort(-w, 1)[:, :6]; v = np.take_along_axis(w, o, 1); v[:, BONES:] = 0; v /= v.sum(1)[:, None]; b = bones[o]; shape = np.zeros((n, 6, 3)); kin = np.ones(n, int); by = (0, np.ones(n), 0); base = lambda M: raised(rest, share, M) if kind == 'shirt' else rest
    if kind == 'shirt': kin = np.where(trunk, rest[:, 1] < EDGE, 2*(far > CUT)).astype(int)
    tail = drape.ease(EDGE, EDGE - 70, rest[:, 1])*trunk if kind == 'shirt' else np.ones(n)
    half = np.load('%s/%s-hip90-steps.npy' % (W, kind))[6]; want = [(1, 0, way('hip90', 6)[0], half)] + [(1, k, U[names.index(q)][1], Y[:, names.index(q)]) for k, q in ((1, 'hip90'), (5, 'knee90'))]
    if kind == 'shirt': want = want[:2] + [(0, k, U[names.index(q)][1], Y[:, names.index(q)]) for k, q in enumerate((*ROW, 'sides90'))] + [(2, k, U[names.index(q)][1], Y[:, names.index(q)]) for k, q in enumerate(('elbows60', 'elbows120'))]; high = np.where(trunk, 1 - drape.ease(110, 140, far), 1); on = np.where(trunk, 0, drape.ease(CUT, CUT + 60, far)); by = (high, tail, on)
    for c, k, M, y in want:
        q = drape.back(M, b, v, y) - base(M) if c else (y - put(M, b, v, base(M))) @ M[1][:, :3]; q *= by[c][:, None]
        for _ in range(5 if c else FEW): q = .4*q + .6*(A @ q)
        q *= (kin == c)[:, None]; l = np.linalg.norm(q, axis=1)[:, None]; shape[:, k] += q*np.minimum(1, (1.3*MOST if c == 0 else 2*MOST if c == 1 and kind == 'shirt' else MOST)/np.maximum(l, 1e-9))   # the arms and the tail of the shirt go farther (far in outfit.js)
    if kind == 'shirt':   # where a raised arm pulls an edge to more than LONG times its length in the pattern, its two points go nearer to each other
        q = S['flat']; e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); l0 = np.maximum(np.concatenate([np.linalg.norm(q[:, i] - q[:, j], axis=1) for i, j in ((0, 1), (1, 2), (2, 0))]), 3); e, one = np.unique(np.sort(e, 1), axis=0, return_index=True); l0 = l0[one]; most = LONG*l0*np.maximum(1, np.linalg.norm(rest[e[:, 0]] - rest[e[:, 1]], axis=1)/l0)
        for k, name in enumerate(ROW):
            M = U[names.index(name)][1]
            for _ in range(20):
                p = posed(M, b, v, base(M), shape, kin, rest); d = p[e[:, 1]] - p[e[:, 0]]; l = np.linalg.norm(d, axis=1); m = (l > most) & (kin[e] == 0).all(1); d = (d*((l - most)/np.maximum(l, 1e-9))[:, None]*.5)[m] @ M[1][:, :3]; c = np.zeros((n, 3)); t = np.zeros(n)
                for a_, g in ((0, d), (1, -d)): np.add.at(c, e[m, a_], g); np.add.at(t, e[m, a_], 1)
                shape[:, k] += c/np.maximum(t, 1)[:, None]
    if kind == 'shirt': J, _ = make('jeans'); jx = np.load(W + '/jeans-rest.npy'); Q = np.load(W + '/jeans-weights.npz'); under = lambda M: (posed(M, Q['b'], Q['w'], jx, Q['shape'], Q['kin'], jx), J['T'])
    else: high = np.tile(np.load(W + '/boot.npz')['P'][:, 1] > 95, 2); under = lambda M: (lambda P, T: (P, T[high[T].all(1)]))(*drape.boots(M))   # the shaft only: the instep would push the hem forward
    shape = out_of(under, kin == 1 if kind == 'shirt' else rest[:, 1] < 230, rest, shape, b, v, kin, base, A); room = np.zeros((n, 3))
    if kind == 'shirt': out_of(under, kin == 1, rest, shape, b, v, kin, base, A, STAND, room, 3.); print('room at rest, most %.1f mm' % np.linalg.norm(room, axis=1).max())
    np.savez('%s/%s-weights.npz' % (W, kind), b=b, w=v, shape=shape, kin=kin, room=room, lift=share)
    for c, r in enumerate(('arms', 'legs', 'elbow')): l = np.linalg.norm(shape[kin == c], axis=2); print('shapes of the', r, '- longest, mm:', l.max(0).round() if len(l) else '-', 'at the limit:', (l > MOST - 1).sum(0) if len(l) else '-')
    if kind == 'shirt':
        near = lambda q: sp.coo_matrix((np.ones(6*len(q)), (q[:, [0, 1, 2, 1, 2, 0]].ravel(), q[:, [1, 2, 0, 0, 1, 2]].ravel())), (len(jx),)*2).tocsr(); O = near(J['T']); O.data[:] = 1; O = sp.diags(1/np.maximum(np.asarray(O.sum(1)).ravel(), 1)) @ O
        t = T[(kin[T] < 2).all(1) & (rest[T][:, :, 1].max(1) < 1300)]; keep = dict(Q); keep['shape'] = ridge(lambda M: posed(M, b, v, base(M) + room, shape, kin, rest), t, J, Q, jx, O); np.savez(W + '/jeans-weights.npz', **keep)
    L = drape.layers(kind, S)
    for (name, M, lo, tr, ar), y in zip(U, Y.transpose(1, 0, 2)):
        p = posed(M, b, v, base(M) + room, shape, kin, rest); d = np.linalg.norm(p - y, axis=1); inside = lambda q: np.minimum(*[np.where(L[:, k] >= 0, drape.sample_all(g, lo, q), 99) for k, g in enumerate((tr, ar))])
        q = inside(p); z = inside(y); print('%-10s from the drape: mean %5.1f, 95 %% under %5.1f mm | inside the body %4.1f %%, deepest %5.1f mm (drape %4.1f %%)' % (name, d.mean(), np.percentile(d, 95), 100*(q < 0).mean(), max(0, -q.min()), 100*(z < 0).mean()), flush=True); np.save('%s/%s-%s-bones.npy' % (W, kind, name), p)
if __name__ == '__main__':
    W = drape.W = sys.argv[1]; globals().update({k: type(globals()[k])(v) for k, v in (a.split('=') for a in sys.argv[4:])}); fit(sys.argv[2], sys.argv[3].split(','))
