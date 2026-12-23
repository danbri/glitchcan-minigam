"""The dressmaker's form under the clothes of Ana: python3 scripts/sdf-body/form.py <target folder> <out.json> [rounds] [head points .f32]
One smooth trunk and chains of round cones on her bones (src/engine/ana/dress-form.js), as large as fits inside the shirt and the trousers in 24 postures of the solver.
The clothes and the neck are the only limits. It is a stand for clothes: no detail, and it says nothing about her shape."""
import json, sys, numpy as np
from scipy.optimize import least_squares
D = sys.argv[1] + '/'; J = json.load(open(D + 'body.json')); R = lambda f, t: np.fromfile(D + f, t); P = R('pos.f32', 'f4').reshape(-1, 3).astype(float) * 1000; T = R('tri.u32', 'u4').reshape(-1, 3).astype(int); G = R('group.i8', 'i1'); F = R('flesh.f32', 'f4'); bone = R('bone.u8', 'u1').reshape(-1, 6).astype(int); wt = R('wt.f32', 'f4').reshape(-1, 6).astype(float); M = R('poses.f32', 'f4').reshape(len(J['names']), -1, 3, 4).astype(float)
M = np.concatenate([np.broadcast_to(np.eye(4)[:3], (1,) + M.shape[1:]), M]); M[..., 3] *= 1000; rest = np.array(J['rest']) * 1000; names = ['rest'] + J['names']
BONE = dict(pelvis=(0, 0), chest=(1, 1), upper=(2, 8), fore=(3, 9), thigh=(10, 13), shin=(11, 14))       # right, left
hip, knee, ankle, sh, el, wr = rest[10], rest[11], rest[12], rest[2], rest[3], rest[4]; v = lambda *a: list(np.array(a[0], float) + a[1:4]) + [a[4]]
# Trunk: ellipses at even heights between LOW and TOP: place x, half depth, half width. A smooth curve goes through them (Catmull and Rom). It bends from the pelvis to the chest between BEND.
LOW, TOP, BEND, ROUND = 880., 1405., (1000., 1220.), 26.
TRUNK = [(-4, 84, 142), (-2, 90, 146), (4, 86, 128), (6, 86, 122), (6, 92, 134), (-4, 88, 140), (-22, 60, 120), (-30, 42, 60)]
# Chains: points in the frame of a bone, x y z radius. A cone lies between two neighbours, so a chain has no gap. pair: also the mirror image.
CHAIN = [('neck', False, 45, [('chest', [-30, 1385, 0, 46]), ('chest', [-20, 1428, 0, 42])]), ('shoulder line', True, 45, [('chest', [-28, 1392, 40, 38]), ('upper', v(sh, -4, -12, -12, 36))]),
  ('leg', True, 40, [('thigh', v(hip, -8, -60, 0, 74)), ('thigh', v(hip, -6, -230, -4, 62)), ('shin', v(knee, 0, 0, 0, 50)), ('shin', v(knee, -14, -120, 0, 48)), ('shin', v(ankle, -4, 45, 0, 34))]),
  ('arm', True, 28, [('upper', v(sh, 0, -20, 0, 42)), ('upper', v(sh, -4, -150, 18, 38)), ('fore', v(el, 0, 0, 0, 34)), ('fore', v(el, 2, -70, 2, 34)), ('fore', v(wr, 0, 105, 0, 28))])]
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def curve(a, u): # a: values at the stations, u: 0 .. n - 1
    i = np.clip(u.astype(int), 0, len(a) - 2); t = (u - i)[:, None]; g = np.vstack([2 * a[0] - a[1], a, 2 * a[-1] - a[-2]]); A, B, C, E = g[i], g[i + 1], g[i + 2], g[i + 3]
    return B + .5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - E + t * (3 * (B - C) + E - A)))
def trunk_(p, a, m):
    q = [(p - m[b][:, 3]) @ m[b][:, :3] for b in (0, 1)]; w = np.clip(((q[0][:, 1] + q[1][:, 1]) / 2 - BEND[0]) / (BEND[1] - BEND[0]), 0, 1); w = (w * w * (3 - 2 * w))[:, None]; q = q[0] * (1 - w) + q[1] * w
    y = q[:, 1]; c = curve(a, (np.clip(y, LOW, TOP) - LOW) / (TOP - LOW) * (len(a) - 1)); r = np.maximum(c[:, 1:], 5); e = np.stack([q[:, 0] - c[:, 0], q[:, 2]], 1) / r; k = np.hypot(*e.T) + 1e-9
    side = k * (k - 1) / (np.hypot(*(e / r).T) + 1e-9) + ROUND; end = np.abs(y - (LOW + TOP) / 2) - (TOP - LOW) / 2 + ROUND; return np.hypot(np.maximum(side, 0), np.maximum(end, 0)) + np.minimum(np.maximum(side, end), 0) - ROUND
def cone(p, a, b, r1, r2):
    ba = b - a; l2 = ba @ ba; rr = r1 - r2; a2 = max(l2 - rr * rr, 1.); il = 1 / l2; pa = p - a; y = pa @ ba; z = y - l2; q = pa * l2 - ba * y[:, None]; x2 = (q * q).sum(1); y2 = y * y * l2; z2 = z * z * l2; k = np.sign(rr) * rr * rr * x2
    return np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il - r2, np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il - r1, (np.sqrt(x2 * a2 * il) + y * rr) * il - r1))
def field(x, p, m):
    """x: all numbers in order. p: points. m: matrices of the bones."""
    o = 0; f = None; at = lambda b, s, q: m[BONE[b][s]][:, :3] @ q + m[BONE[b][s]][:, 3]
    f = trunk_(p, x[:3 * len(TRUNK)].reshape(-1, 3), m); o = 3 * len(TRUNK)
    trunk = None
    for n, pair, k, pts in CHAIN:
        u = x[o:o + 4 * len(pts)].reshape(-1, 4); o += u.size
        if n in ('leg', 'arm') and trunk is None: trunk = f
        for s in range(1 + pair):
            q = [at(b, s, w[:3] * (1, 1, -1 if s else 1)) for (b, _), w in zip(pts, u)]; d = np.min([cone(p, q[i], q[i + 1], u[i, 3], u[i + 1, 3]) for i in range(len(q) - 1)], 0)
            f = smin(f, d, k) if trunk is None else np.minimum(f, smin(trunk, d, k))                        # arms and legs join the trunk only
    return f
main = bone[np.arange(len(P)), wt.argmax(1)]; hair = np.zeros(len(P), bool); hair[T[G >= 8].ravel()] = 1
cloth = ~hair & ((F <= .3) | (main > 30)) & (P[:, 1] < 1440) & (P[:, 1] > 130) & np.isin(main, [0, 1, 2, 3, 8, 9, 10, 11, 13, 14, *range(17, 45)]) & ~((main > 30) & (P[:, 1] < 905)) & ~((np.hypot(P[:, 0] + 25, P[:, 2]) < 75) & (P[:, 1] > 1395))
tri = T[cloth[T].all(1)]; at0 = np.r_[np.where(cloth)[0], tri[:, 0]]
def shirt(m): W = np.einsum('nj,njab->nab', wt, m[bone]); q = np.einsum('nab,nb->na', W[:, :, :3], P) + W[:, :, 3]; return np.r_[q[cloth], q[tri].mean(1)]
if __name__ == '__main__':
    rng = np.random.default_rng(1); clouds = [shirt(m) for m in M]; ids = [rng.choice(len(clouds[0]), 4000 if i == 0 else 900, replace=False) for i in range(len(M))]
    skin = np.fromfile(sys.argv[4], 'f4').reshape(-1, 3) * 1000. if len(sys.argv) > 4 else np.zeros((0, 3)); skin = skin[skin[:, 1] < 1490]
    x0, free, size = [], [], []
    for g in TRUNK: x0 += g; free += [1, 1, 1]; size += [0, 1, 1]
    for n, pair, _, pts in CHAIN:
        for _, g in pts: x0 += g; free += [1, 0, pair, 1]; size += [0, 0, 0, 1]                              # heights stay, so that the parts keep their order
    x0 = np.array(x0, float); free = np.array(free, bool); size = np.array(size, bool)[free]; z0 = x0[free]; use = [0, 1, 6, 7, 8, 10, 12, 14, 16, 18, 20, 22, 24]
    lo = np.where(size, .7 * z0, z0 - 25); hi = np.where(size, 1.35 * z0, z0 + 25); soft = np.where(size, .4, 2.); nt = 3 * len(TRUNK)
    def cost(z):
        x = x0.copy(); x[free] = z; out = []
        for i in use: d = field(x, clouds[i][ids[i]], M[i]) - 5; out.append(np.where(d < 0, 6 * d, .3 * np.sqrt(np.abs(d) + 1)))    # inside always counts; close is only a wish
        if len(skin): d = field(x, skin, M[0]) - 3; out.append(np.where(d < 0, 6 * d, 0))
        o = nt; even = [2.5 * np.diff(x[:nt].reshape(-1, 3) - x0[:nt].reshape(-1, 3), 2, 0).ravel()]                          # changes of the first shape are smooth along the parts
        for c in CHAIN: a = (x - x0)[o:o + 4 * len(c[3])].reshape(-1, 4); o += a.size; even.append(1.5 * np.diff(a, 2 if len(a) > 2 else 1, axis=0).ravel())
        return np.r_[np.concatenate(out), soft * (z - z0), np.concatenate(even)]
    r = least_squares(cost, z0, bounds=(lo, hi), max_nfev=int(sys.argv[3]) if len(sys.argv) > 3 else 25, x_scale=10); x = x0.copy(); x[free] = r.x
    for i, m in enumerate(M): d = field(x, clouds[i], m); b = d < 0; print('%-12s least %6.1f mm  outside the cloth %4d of %d  middle %5.1f  %s' % (names[i], d.min(), b.sum(), len(d), np.median(d), dict(zip(*[q.tolist() for q in np.unique(main[at0[b]], return_counts=True)])) if b.any() else ''))
    if len(skin): print('neck least', field(x, skin, M[0]).min().round(1))
    o = 0; out = dict(low=LOW, top=TOP, bend=BEND, round=ROUND, trunk=[], chains=[]); q = lambda n: [round(float(e), 1) for e in x[o:o + n]]
    for _ in TRUNK: out['trunk'].append(q(3)); o += 3
    for n, pair, k, pts in CHAIN:
        c = dict(n=n, pair=pair, k=k, limb=n in ('leg', 'arm'), points=[])
        for b, _ in pts: c['points'].append(dict(bone=b, v=q(4))); o += 4
        out['chains'].append(c)
    json.dump(out, open(sys.argv[2], 'w'), indent=1)
