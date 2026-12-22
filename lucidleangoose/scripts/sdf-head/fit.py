"""Least squares of the analytic head to the mesh: python3 scripts/sdf-head/fit.py <target folder> <in.json> <out.json> steps [new bumps] [lr]
Points on the skin (distance 0, way of the normal) and 1 to 20 mm away along the normal. New bumps start where the error is greatest."""
import json, sys, time, numpy as np, torch
from scipy.spatial import cKDTree
from common import Target, normals
from model import load, grad, D
torch.set_num_threads(3); torch.manual_seed(1); rng = np.random.default_rng(1)
REGIONS = ['eyes', 'nose', 'mouth', 'cheeks', 'jaw', 'brow', 'ears', 'scalp', 'neck']
def region(p):
    x, y, w = p[:, 0], p[:, 1], np.abs(p[:, 2]); r = np.full(len(p), 7)
    r[(y < -100) & (x < -20)] = 8; r[(x < -100) & (y < -60)] = 8; r[(x > -60) & (y > 14) & (y < 45)] = 5; r[(x > -60) & (y <= 14) & (y > -95)] = 3; r[(y <= -80) & (x > -75) & ~((y < -128 + 0 * x) | ((y < -100) & (x < -25)))] = 4
    r[(x > 8) & (y < -52) & (y > -95) & (w < 32)] = 2; r[(x > 14) & (y <= 5) & (y > -52) & (w < 20)] = 1; r[(x > 0) & (y < 14) & (y > -16) & (w > 12) & (w < 56)] = 0; r[(w > 68) & (y < 12) & (y > -72) & (x < -58)] = 6; return r
WEIGHT = np.array([4, 4, 4, 1.6, 1.4, 1.4, .5, .5, .4])
def cloud(T, pose, count, seed=0):
    """Even points on the visible skin: place, normal, weight."""
    p = T.pose(pose); n = normals(p, T.tri); sh = np.fromfile(T.dir + '/shade.u8', 'u1') / 255.; ok = (T.part[T.tri] == 0).all(1); t = T.tri[ok]; area = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1)
    g = np.random.default_rng(seed); mid = p[t].mean(1); w = area * WEIGHT[region(mid)] ** .7; i = g.choice(len(t), count, p=w / w.sum()); u = g.random((count, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); b = np.c_[1 - u.sum(1), u]
    P = (p[t[i]] * b[..., None]).sum(1); N = (n[t[i]] * b[..., None]).sum(1); N /= np.linalg.norm(N, axis=1, keepdims=True); s = (sh[t[i]] * b).sum(1); r = region(P); W = WEIGHT[r] ** .3 * np.clip((s - .04) / .2, 0, 1) * (P[:, 1] > -205); return P, N, W, r
def shell(P, N, W):
    """Points beside the skin with their true distance."""
    k = cKDTree(P); d = np.where(rng.random(len(P)) < .6, rng.uniform(-6, 6, len(P)), rng.uniform(-14, 20, len(P))); q = P + d[:, None] * N; near, i = k.query(q); v = np.sign(d) * near; ok = (np.abs(near) > .8 * np.abs(d)) & (W > 0); return q[ok], v[ok], W[ok]
def report(H, T, pose='rest', count=20000):
    P, N, W, r = cloud(T, pose, count, 9); d, g = [], []
    for c in torch.tensor(P, dtype=D).split(5000): a, b = grad(H, c); d.append(a.detach()); g.append(b)
    d, g = torch.cat(d).numpy(), torch.cat(g).numpy(); L = np.linalg.norm(g, axis=1); e = np.abs(d) / np.maximum(L, .5); a = np.degrees(np.arccos(np.clip((g * N).sum(1) / np.maximum(L, 1e-6), -1, 1))); out = {}
    for i, k in enumerate(REGIONS):
        m = (r == i) & (W > .3 * WEIGHT[i] ** .3); out[k] = dict(mean=round(float(e[m].mean()), 3), p95=round(float(np.percentile(e[m], 95)), 2), worst=round(float(e[m].max()), 2), angle=round(float(a[m].mean()), 1))
    m = W > .3; out['all'] = dict(mean=round(float(e[m].mean()), 3), p95=round(float(np.percentile(e[m], 95)), 2), worst=round(float(e[m].max()), 2), angle=round(float(a[m].mean()), 1)); return out
def grow(H, T, count):
    """New bumps at the greatest errors, each as large as the patch of equal sign round it."""
    P, N, W, r = cloud(T, 'rest', 16000, 3); m = P[:, 2] >= -.5; P, N, W, r = P[m], N[m], W[m], r[m]
    with torch.no_grad(): d = torch.cat([H(c) for c in torch.tensor(P, dtype=D).split(8000)]).numpy()
    k = cKDTree(P); left = d.copy(); H.write()
    for _ in range(count):
        best = None
        for s in (3., 5., 9., 16.):
            i = rng.choice(len(P), 700, replace=False, p=(q := np.abs(left) * W + 1e-9) / q.sum())
            for c, near in zip(i, k.query_ball_point(P[i], 2 * s)):
                g = np.exp(-((P[near] - P[c]) ** 2).sum(1) / s ** 2); wt = W[near] ** 2; a = (wt * g * left[near]).sum() / (wt * g * g).sum(); gain = a * a * (wt * g * g).sum() * (.5 if len(near) < 8 else 1)
                if best is None or gain > best[0]: best = (gain, c, s, a, near, g)
        _, c, s, a, near, g = best; side = 'mid' if P[c, 2] < .45 * s else 'pair'; at = P[c].copy()
        if side == 'mid': at[2] = 0
        H.data['bumps'].append(dict(s=side, v=[*map(float, at), s, s, s, .01, .01, .01], a=float(-a * .7))); left[near] -= .7 * a * g
    json.dump(H.data, open('/tmp/grown.json', 'w')); return load('/tmp/grown.json')

if __name__ == '__main__':
    T = Target(sys.argv[1]); H = load(sys.argv[2]); steps = int(sys.argv[4]); more = int(sys.argv[5]) if len(sys.argv) > 5 else 0; rate = float(sys.argv[6]) if len(sys.argv) > 6 else 1.
    if more: H = grow(H, T, more)
    P, N, W, r = cloud(T, 'rest', 120000); q, v, Wq = shell(P, N, W); P, N, W, q, v, Wq = [torch.tensor(x, dtype=D) for x in (P, N, W, q, v, Wq)]; scale = dict(e=.15, c=.15, k=.02, b=.08, a=.02, up=.003, low=.003, shell=.01, crease=.004, fold=.004, lidk=.01, mu=.02, ml=.02, mk=.01)
    # Turns are radians, all other numbers of a shape are mm: scale the steps.
    unit = {k: torch.ones_like(x) for k, x in H.P.items()}; unit['e'][:, 6:] = .03
    if len(H.P['b']): unit['b'][:, 6:] = .05
    raw = {k: (x / unit[k]).detach().requires_grad_(True) for k, x in H.P.items()}; opt = torch.optim.Adam([dict(params=[raw[k]], lr=scale[k] * rate, base=scale[k] * rate) for k in raw], betas=(.9, .98)); t0 = time.time(); start = {k: x.detach().clone() for k, x in H.P.items()}; keep = 0.
    for i in range(steps):
        f = min(1, (i + 1) / 30) * (.5 + .5 * np.cos(np.pi * i / steps)) * .97 + .03
        for g in opt.param_groups: g['lr'] = g['base'] * f
        H.P = {k: raw[k] * unit[k] for k in raw}; a = torch.randint(len(P), (3000,)); b = torch.randint(len(q), (1200,)); x = P[a].clone().requires_grad_(True); d, g = grad(H, x, True); L = g.norm(dim=-1).clamp_min(.05); w = W[a]
        on = (w * (torch.sqrt(d * d + .01) - .1)).mean(); way = (w * (1 - (g * N[a]).sum(-1) / L)).mean(); eik = ((L - 1).abs() * w).mean(); o = H(q[b]) - v[b]; off = (Wq[b] * torch.nn.functional.huber_loss(o, torch.zeros_like(o), reduction='none', delta=.5) / (1 + v[b].abs() * .5)).mean()
        size = 0.
        if len(raw['a']): B = H.P['b'][:, 3:6].abs(); size = 1e-3 * H.P['a'].abs().mean() + .02 * (1.2 - B).clamp_min(0).pow(2).sum() + .01 * (H.P['a'].abs()[:, None] / B - .45).clamp_min(0).pow(2).sum()
        loss = on + 6 * way + .03 * eik + .15 * off + size; opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(list(raw.values()), 20.); opt.step()
        if i % 100 == 0 or i == steps - 1: print(i, round(time.time() - t0), 's on %.3f way %.4f eik %.3f off %.3f' % (on, way, eik, off), flush=True)
        if i % 300 == 299: H.P = {k: (raw[k] * unit[k]).detach() for k in raw}; json.dump(H.write(), open(sys.argv[3], 'w'))
    H.P = {k: (raw[k] * unit[k]).detach() for k in raw}; json.dump(H.write(), open(sys.argv[3], 'w')); print(json.dumps(report(H, T)))
