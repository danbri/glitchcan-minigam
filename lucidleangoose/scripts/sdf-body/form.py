"""The dressmaker's form under the clothes of Ana: python3 scripts/sdf-body/form.py <target folder> <out.json> [rounds]
A few round cones and ellipsoids on her bones (src/engine/ana/dress-form.js), made as large as fits inside the shirt and the trousers in many postures of the solver.
The clothes are the only target. It is a stand for clothes, not a body: no detail, and nothing is said about her shape."""
import json, sys, numpy as np
from scipy.optimize import least_squares
D = sys.argv[1] + '/'; J = json.load(open(D + 'body.json')); R = lambda f, t: np.fromfile(D + f, t); P = R('pos.f32', 'f4').reshape(-1, 3).astype(float) * 1000; T = R('tri.u32', 'u4').reshape(-1, 3).astype(int); G = R('group.i8', 'i1'); F = R('flesh.f32', 'f4'); bone = R('bone.u8', 'u1').reshape(-1, 6).astype(int); wt = R('wt.f32', 'f4').reshape(-1, 6).astype(float); M = R('poses.f32', 'f4').reshape(len(J['names']), -1, 3, 4).astype(float)
M = np.concatenate([np.broadcast_to(np.eye(4)[:3], (1,) + M.shape[1:]), M]); M[..., 3] *= 1000; rest = np.array(J['rest']) * 1000
PEL, CH, UP, FO, TH, SH = [0, 0], [1, 1], [2, 8], [3, 9], [10, 13], [11, 14]                                # right, left
hip, knee, ankle, sh, el = rest[10], rest[11], rest[12], rest[2], rest[3]; v = lambda *a: np.array(a, float)
# n, kind, pair, bones, first guess, k. cone: end, end, radius, radius. ball: middle, radii.
PARTS = [('chest', 'e', 0, (CH, CH), [-10, 1265, 0, 95, 130, 135], 1), ('shoulders', 'e', 0, (CH, CH), [-25, 1365, 0, 65, 60, 125], 60), ('waist', 'e', 0, (PEL, CH), [0, 1110, 0, 85, 110, 120], 70), ('hips', 'e', 0, (PEL, PEL), [-5, 950, 0, 100, 95, 150], 70),
  ('neck', 'c', 0, (CH, CH), [-30, 1390, 0, -22, 1440, 0, 52, 48], 50), ('shoulder line', 'c', 1, (CH, UP), [-28, 1392, 40, *(sh + v(-4, -18, -14)), 40, 36], 50)]
ARM = [('upper arm', 'c', 1, (UP, UP), [*(sh + v(0, -20, 0)), *(el + v(0, 30, 0)), 42, 34], 1), ('elbow', 'c', 1, (UP, FO), [*(el + v(0, 30, 0)), *(el + v(0, -25, 0)), 34, 34], 2)]
LEG = [('thigh', 'c', 1, (TH, TH), [*(hip + v(-8, -60, 0)), *(knee + v(0, 30, 0)), 76, 48], 1), ('knee', 'c', 1, (TH, SH), [*(knee + v(0, 30, 0)), *(knee + v(-4, -40, 0)), 48, 46], 2), ('shin', 'c', 1, (SH, SH), [*(knee + v(-10, -90, 0)), *(ankle + v(-4, 45, 0)), 48, 32], 14)]
ALL = PARTS + LEG + ARM; JOIN = (40, 28)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def ball(p, c, r): q = (p - c) / r; k0 = np.linalg.norm(q, axis=-1) + 1e-9; return k0 * (k0 - 1) / (np.linalg.norm(q / r, axis=-1) + 1e-12)
def cone(p, a, b, r1, r2):
    ba = b - a; l2 = ba @ ba; rr = r1 - r2; a2 = max(l2 - rr * rr, 1.); il = 1 / l2; pa = p - a; y = pa @ ba; z = y - l2; q = pa * l2 - ba * y[:, None]; x2 = (q * q).sum(1); y2 = y * y * l2; z2 = z * z * l2; k = np.sign(rr) * rr * rr * x2
    return np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il - r2, np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il - r1, (np.sqrt(x2 * a2 * il) + y * rr) * il - r1))
def field(x, p, m):
    """x: numbers of all parts. p: points. m: matrices of the bones."""
    o = 0; got = []
    for n, t, pair, (A, B), g, k in ALL:
        u = x[o:o + len(g)]; o += len(g); d = None
        for s in range(1 + pair):
            w = u.copy()
            if s: w[2] *= -1; w[5] *= -1 if t == 'c' else 1
            at = lambda q, b: m[b[s]][:, :3] @ q + m[b[s]][:, 3]
            if t == 'c': e = cone(p, at(w[:3], A), at(w[3:6], B), abs(w[6]), abs(w[7]))
            else: b = m[A[s]] if A is B else (m[A[s]] + m[B[s]]) / 2; Q = b[:, :3]; e = ball((p - (Q @ w[:3] + b[:, 3])) @ (Q if A is B else m[A[s]][:, :3]), np.zeros(3), np.abs(w[3:6]))
            got.append((n, s, e, k))
    trunk = None
    for n, s, e, k in got:
        if n in [q[0] for q in PARTS]: trunk = e if trunk is None else smin(trunk, e, k)
    f = trunk
    for names, j in zip(([q[0] for q in LEG], [q[0] for q in ARM]), JOIN):
        for s in (0, 1):
            d = None
            for n, t, e, k in got:
                if n in names and t == s: d = e if d is None else smin(d, e, k)
            f = np.minimum(f, smin(trunk, d, j))
    return f
main = bone[np.arange(len(P)), wt.argmax(1)]; hair = np.zeros(len(P), bool); hair[T[G >= 8].ravel()] = 1
cloth = ~hair & (F <= .3) & (np.arange(len(P)) < J['sewn']) & (P[:, 1] < 1440) & (P[:, 1] > 130) & np.isin(main, [0, 1, 2, 3, 8, 9, 10, 11, 13, 14, *range(17, 45)]) & (np.hypot(P[:, 0], P[:, 2]) > 20) & ~((np.abs(P[:, 2]) < 45) & (P[:, 1] > 1400))
tri = T[cloth[T].all(1)]; w3 = lambda m: np.einsum('nj,njab->nab', wt, m[bone])
def shirt(m): W = w3(m); q = np.einsum('nab,nb->na', W[:, :, :3], P) + W[:, :, 3]; return np.r_[q[cloth], q[tri].mean(1)]
if __name__ == '__main__':
    rng = np.random.default_rng(1); clouds = [shirt(m) for m in M]; ids = [rng.choice(len(clouds[0]), 2600 if i == 0 else 700, replace=False) for i in range(len(M))]; x0 = np.concatenate([np.array(q[4], float) for q in ALL]); use = [0, 1, 6, 7, 8, 11, 12, 16, 20, 23, 24]
    lock = np.concatenate([[not q[2] and i == 2 or (not q[2] and q[1] == 'c' and i == 5) for i in range(len(q[4]))] for q in ALL]); free = ~lock
    def cost(z):
        x = x0.copy(); x[free] = z; out = []
        for i in use: d = field(x, clouds[i][ids[i]], M[i]) - 5; out.append(np.where(d < 0, 6 * d, .35 * np.sqrt(np.abs(d) + 1)) * (1 if i else 1.3)) # inside always counts; close is only wished for
        return np.r_[np.concatenate(out), .15 * (z - x0[free])]
    r = least_squares(cost, x0[free], max_nfev=int(sys.argv[3]) if len(sys.argv) > 3 else 25, x_scale=10, verbose=0); x = x0.copy(); x[free] = r.x
    for i, m in enumerate(M): d = field(x, clouds[i], m); print('%-14s least %6.1f mm  under 0: %4d of %d  middle %5.1f' % ((['rest'] + J['names'])[i], d.min(), (d < 0).sum(), len(d), np.median(d)))
    NAMES = {id(PEL): 'pelvis', id(CH): 'chest', id(UP): 'upper', id(FO): 'fore', id(TH): 'thigh', id(SH): 'shin'}; o = 0; out = []
    for n, t, pair, (A, B), g, k in ALL: out.append(dict(n=n, t=t, k=k, pair=bool(pair), bones=[NAMES[id(A)], NAMES[id(B)]], v=[round(float(q), 1) for q in x[o:o + len(g)]])); o += len(g)
    a, b = len(PARTS), len(PARTS) + len(LEG); json.dump(dict(trunk=out[:a], limbs=[dict(n='leg', k=JOIN[0], parts=out[a:b]), dict(n='arm', k=JOIN[1], parts=out[b:])]), open(sys.argv[2], 'w'), indent=1)
