"""Least squares (Levenberg-Marquardt) of the analytic head to the mesh: python3 scripts/sdf-head/fit.py <target folder> <in.json> <out.json> rounds [new bumps] [points]
Rows: distance 0 at points of the skin; no slope along the skin there; the true distance 1 to 14 mm away. New bumps start where the error is greatest."""
import ctypes as C, json, sys, time, numpy as np
from scipy.spatial import cKDTree
from common import Target, normals
from field import Field, lib, at
REGIONS = ['eyes', 'nose', 'mouth', 'cheeks', 'jaw', 'brow', 'ears', 'scalp', 'neck']
WEIGHT = np.array([4, 4, 4, 1.6, 1.4, 1.4, .8, .5, .5])
def region(p):
    x, y, w = p[:, 0], p[:, 1], np.abs(p[:, 2]); r = np.full(len(p), 7)
    r[(y < -100) & (x < -20)] = 8; r[(x < -100) & (y < -60)] = 8; r[(x > -60) & (y > 14) & (y < 45)] = 5; r[(x > -60) & (y <= 14) & (y > -95)] = 3; r[(y <= -80) & (x > -75) & ~((y < -128) | ((y < -100) & (x < -25)))] = 4
    r[(x > 8) & (y < -52) & (y > -95) & (w < 32)] = 2; r[(x > 14) & (y <= 5) & (y > -52) & (w < 20)] = 1; r[(x > 0) & (y < 14) & (y > -16) & (w > 12) & (w < 56)] = 0; r[(w > 68) & (y < 12) & (y > -72) & (x < -58)] = 6; return r
def cloud(T, pose, count, seed=0):
    """Points on the visible skin: place, normal, weight, region. More points where the weight is greater."""
    p = T.pose(pose); n = normals(p, T.tri); sh = np.fromfile(T.dir + '/shade.u8', 'u1') / 255.; ok = (T.part[T.tri] == 0).all(1); t = T.tri[ok]; area = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1)
    g = np.random.default_rng(seed); w = area * WEIGHT[region(p[t].mean(1))]; i = g.choice(len(t), count, p=w / w.sum()); u = g.random((count, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); b = np.c_[1 - u.sum(1), u]
    P = (p[t[i]] * b[..., None]).sum(1); N = (n[t[i]] * b[..., None]).sum(1); N /= np.linalg.norm(N, axis=1, keepdims=True); s = (sh[t[i]] * b).sum(1); return P, N, np.clip((s - .04) / .2, 0, 1) * np.clip((P[:, 1] + 234) / 8, 0, 1), region(P)
def rows(T, pose, count, seed):
    """Weights, field places and wanted values of the least squares."""
    P, N, W, r = cloud(T, pose, count, seed); k = W > .02; P, N, W, r = P[k], N[k], W[k], r[k]; g = np.random.default_rng(seed + 1); n = len(P); a = np.cross(N, np.eye(3)[np.argmin(np.abs(N), 1)]); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(N, a); e = .25; Z = np.zeros(n); out = []
    out.append((P[:, None].repeat(2, 1), np.c_[W, Z], Z, np.full(n, 1.0)))
    for t in (a, b): out.append((np.stack([P + e * t, P - e * t], 1), np.c_[W, -W] * 3.5 / (2 * e), Z, np.full(n, .8)))
    d = np.where(g.random(n) < .6, g.uniform(-5, 6, n), g.uniform(-10, 14, n)); q = P + d[:, None] * N; near, _ = cKDTree(P).query(q); v = np.sign(d) * near; ok = np.abs(near) > .8 * np.abs(d); w = .25 * W * ok / (1 + np.abs(d) * .4); out.append((q[:, None].repeat(2, 1), np.c_[w, Z], w * v, np.full(n, .3)))
    free = np.c_[g.uniform(-185, 70, n), g.uniform(-240, 125, n), g.uniform(-110, 110, n)]; near, i = cKDTree(P).query(free); ok = (near > 3) & (((free - P[i]) * N[i]).sum(1) > .5 * near) & (free[:, 1] > -225); out.append((free[ok][:, None].repeat(2, 1), np.c_[np.full(ok.sum(), .3), Z[ok]], .3 * .6 * near[ok], np.full(ok.sum(), -.6))) # nothing may stand in the air
    near, i = cKDTree(P).query(free); ok = (near > 2) & (((free - P[i]) * N[i]).sum(1) < -.7 * near) & (free[:, 1] > -225) & ((free[:, 0] < -25) | (np.abs(free[:, 2]) > 60)); out.append((free[ok][:, None].repeat(2, 1), np.c_[np.full(ok.sum(), -.3), Z[ok]], .3 * .6 * near[ok], np.full(ok.sum(), -.6))) # and there is no hole
    q = np.c_[g.uniform(-12, 34, n), g.uniform(-26, 26, n), g.uniform(4, 62, n) * g.choice([-1, 1], n)]; near, i = cKDTree(P).query(q); s = ((q - P[i]) * N[i]).sum(1); ball = np.linalg.norm(np.abs(q) * [0, 0, 1] + q * [1, 1, 0] - [0, 0, 32.4], axis=1); inside = (near > .8) & (s < -.7 * near) & (ball > 19.5) # no pits round the eyes
    out.append((q[inside][:, None].repeat(2, 1), np.c_[np.full(inside.sum(), -.8), Z[inside]], .8 * .5 * near[inside], np.full(inside.sum(), -.8)))
    p, c, y, h = [np.ascontiguousarray(np.concatenate([o[i] for o in out]), float) for i in range(4)]; return p, c, y, h
def solve(H, data, rounds, prior=None, stay=1e-3, log=print, lam=1e-2):
    """prior: numbers that the parameters stay near, with strength stay (shares of unit)."""
    p, c, y, hu = data; n = len(p); H.build(H.x, True); x = H.x.copy(); np_ = len(x); prior = x.copy() if prior is None else prior; U = H.unit; t0 = time.time(); H.build(x); best = lib().cost(C.byref(H.c), n, 2, at(p), at(c), at(y), at(hu)) + n * (stay * ((x - prior) / U) ** 2).sum() / np_
    for it in range(rounds):
        H.build(x, True); A = np.zeros((np_, np_)); b = np.zeros(np_); res = np.zeros(n); lib().normal(C.byref(H.c), np_, n, 2, at(p), at(c), at(y), at(hu), at(A), at(b), at(res))
        A = A * U[:, None] * U; b = b * U; s = n * stay / np_; A[np.diag_indices(np_)] += s; b += s * (x - prior) / U; live = ~H.dead; good = False
        for _ in range(7):
            on = live.copy(); z = x.copy()
            for _ in range(3): # a number that wants to go over its limit goes to the limit, and the others are solved again
                D = A[np.ix_(on, on)].copy(); q = np.diag_indices(len(D)); D[q] += lam * (D[q] + 1e-3 * n / np_); dx = np.zeros(np_); dx[on] = -np.linalg.solve(D, b[on]); want = x + np.clip(dx, -6, 6) * U; z = limit(H, want); over = np.abs(z - want) > 1e-9
                if not (over & on).any(): break
                on &= ~over
            H.build(z); now = lib().cost(C.byref(H.c), n, 2, at(p), at(c), at(y), at(hu)) + n * (stay * ((z - prior) / U) ** 2).sum() / np_
            if now < best: good = True; break
            lam *= 5
        if not good:
            H.build(x); log(it, 'no better step'); break
        gain = 1 - now / best; x = z; best = now; lam = max(lam / 4, 1e-6); log(it, round(time.time() - t0), 's cost %.4f lam %.0e mean distance %.3f' % (now / n, lam, np.abs(res[:n // 5]).mean()), flush=True) if log is print else None
        if gain < 2e-4: break
    H.build(x); return best / n
def limit(H, x):
    x = x.copy(); o = 0
    for (key, i) in H.name:
        if key[0] == 'shapes' and key[2] == 'k': x[o] = np.clip(x[o], .3, 7 if H.data['shapes'][key[1]].get('g') == 'ear' else 45)
        elif key[0] == 'shapes' and H.data['shapes'][key[1]]['t'] == 'e' and 3 <= i < 6: x[o] = max(6 if H.data['shapes'][key[1]]['n'] == 'orbit' else 2.5 if H.data['shapes'][key[1]].get('g') != 'nose' else 1.2, abs(x[o]))
        elif key[0] == 'shapes' and H.data['shapes'][key[1]]['t'] == 'c' and i > 5: x[o] = max(1.2, abs(x[o]))
        elif key[0] == 'bumps' and 3 <= i < 6: x[o] = np.clip(abs(x[o]), 2.2, 40)
        elif key[0] == 'bumps' and i == 9: r = (.3 if np.hypot(x[o - 8], abs(x[o - 7]) - 32) < 26 and x[o - 9] > -10 else .5) * min(x[o - 6:o - 3]); x[o] = np.clip(x[o], -r, r) # near the eyes no steep hills
        elif key[0].startswith('lids'): x[o] = np.clip(x[o], 0, 1.4) if key[1] == 'fold' and i == 0 else np.clip(x[o], .06, 1.5) if key[1] == 'fold' and i in (1, 3) else np.clip(x[o], -2.2, 2.2) if key[1] == 'shell' else np.clip(x[o], .3, .8 if i else 6.) if key[1] == 'k' else x[o]
        elif key[0] == 'mouth' and i == 14: x[o] = max(.15, x[o])
        o += 1
    return x
def report(H, T, pose='rest', count=24000):
    P, N, W, r = cloud(T, pose, count, 9); g = H.slope(P); L = np.linalg.norm(g, axis=1); e = np.abs(H(P)) / np.maximum(L, .5); a = np.degrees(np.arccos(np.clip((g * N).sum(1) / np.maximum(L, 1e-6), -1, 1))); out = {}
    for i, k in [*enumerate(REGIONS), (None, 'face (without ears, scalp, neck)')]: m = ((r == i) if i is not None else (r < 6)) & (W > .3); out[k] = dict(mean=round(float(e[m].mean()), 3), p95=round(float(np.percentile(e[m], 95)), 2), worst=round(float(e[m].max()), 2), angle=round(float(a[m].mean()), 1))
    return out
def grow(H, T, count, seed=3):
    """New bumps at the greatest errors, each as large as the patch of equal sign round it."""
    P, N, W, r = cloud(T, 'rest', 14000, seed); m = ((P[:, 2] >= -.5) | (r == 8)) & (W > .1); P, N, W, r = P[m], N[m], W[m], r[m]; left = H(P); d = H.write(); k = cKDTree(P); rng = np.random.default_rng(seed)
    for _ in range(count):
        best = None
        for s in (2.5, 4., 7., 12., 20.):
            q = np.abs(left) * W + 1e-9; i = rng.choice(len(P), 250, replace=False, p=q / q.sum())
            for c, near in zip(i, k.query_ball_point(P[i], 1.8 * s)):
                g = np.exp(-((P[near] - P[c]) ** 2).sum(1) / s ** 2); wt = W[near] ** 2; a = (wt * g * left[near]).sum() / (wt * g * g).sum(); gain = a * a * (wt * g * g).sum()
                if best is None or gain > best[0]: best = (gain, c, s, a)
        _, c, s, a = best; side = 'one' if r[c] == 8 else 'mid' if P[c, 2] < .4 * s else 'pair'; z = P[c].copy()
        if side == 'mid': z[2] = 0
        d['bumps'].append(dict(s=side, v=[*map(float, z), s, s, s, .01, .01, .01], a=float(-a * .7))); left -= .7 * a * np.exp(-((P - z) ** 2).sum(1) / s ** 2)
    return Field(d)
if __name__ == '__main__':
    T = Target(sys.argv[1]); H = Field(sys.argv[2]); rounds = int(sys.argv[4]); more = int(sys.argv[5]) if len(sys.argv) > 5 else 0; count = int(sys.argv[6]) if len(sys.argv) > 6 else 12000
    if more: H = grow(H, T, more, len(H.data['bumps']) + 3)
    stay = np.full(len(H.x), 3e-4); stay[[k[0][0] == 'lids' and k[0][1] in ('up', 'low') for k in H.name]] = 30. # start.py measured the edges of the lids
    H.x = limit(H, H.x); solve(H, rows(T, 'rest', count, len(H.data['bumps'])), rounds, stay=stay); json.dump(H.write(), open(sys.argv[3], 'w'))
    print(len(H.data['shapes']), 'shapes', len(H.data['bumps']), 'bumps', len(H.x) - H.dead.sum(), 'numbers'); [print('%-34s' % k, *['%s %6.2f' % q for q in v.items()]) for k, v in report(H, T).items()]
