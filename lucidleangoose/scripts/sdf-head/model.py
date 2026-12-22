"""The analytic head as a torch function of its parameter list. The list is data (head.json); src/engine/ana/analytic-head.js reads the same file.

Lengths in mm from the middle between the eyes: x forward, y up, z to the person's right. Parts in this order:
  shapes   ellipsoid 'e' (middle 3, radii 3, turn 3) or round cone 'c' (end 3, end 3, radius, radius), joined '+' or cut '-' with a soft edge k.
           'mid' stands on the middle plane, 'pair' has a mirror image; the two halves of a pair are joined to each other first.
  lids     a shell round each eye ball, the crease above it, and the opening between two curves: angle about the axis of the lids against the side way.
  mouth    the cut between two curves.
  bumps    soft hills and hollows, amplitude * exp(-q2), added to the distance.
Distance to an ellipsoid and to a round cone, and the polynomial smooth minimum: Inigo Quilez, https://iquilezles.org/articles/distfunctions/ (MIT). The shapes and all numbers are our own."""
import json, math, numpy as np, torch
D = torch.float32

def turn(v):
    a = v.pow(2).sum(-1, keepdim=True).clamp_min(1e-12).sqrt(); u = v / a; c, s = torch.cos(a)[..., None], torch.sin(a)[..., None]; x, y, z = u.unbind(-1); o = torch.zeros_like(x)
    K = torch.stack([o, -z, y, z, o, -x, -y, x, o], -1).reshape(*v.shape[:-1], 3, 3); return torch.eye(3, dtype=v.dtype) * c + s * K + (1 - c) * u[..., :, None] * u[..., None, :]
def smin(a, b, k): h = (k - (a - b).abs()).clamp_min(0) / k; return torch.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)

FLIP_E = torch.tensor([1, 1, -1, 1, 1, 1, -1, -1, 1.]); FLIP_C = torch.tensor([1, 1, -1, 1, 1, -1, 1, 1.])
MID_E = torch.tensor([1, 1, 0, 1, 1, 1, 0, 0, 1.]); MID_C = torch.tensor([1, 1, 0, 1, 1, 0, 1, 1.])
POLY = 7

class Head:
    def __init__(self, data):
        self.data = data; t = lambda v: torch.tensor(v, dtype=D, requires_grad=True); s, b = data['shapes'], data['bumps']
        self.e = [i for i, x in enumerate(s) if x['t'] == 'e']; self.c = [i for i, x in enumerate(s) if x['t'] == 'c']
        self.P = dict(e=t([s[i]['v'] for i in self.e]), c=t([s[i]['v'] for i in self.c]), k=t([math.log(x['k']) for x in s]), b=t([x['v'] for x in b] or np.zeros((0, 9)).tolist()), a=t([x['a'] for x in b] or []),
                      up=t(data['lids']['up']), low=t(data['lids']['low']), shell=t(data['lids']['shell']), crease=t(data['lids']['crease']), fold=t(data['lids']['fold']), lidk=t([math.log(x) for x in data['lids']['k']]),
                      mu=t(data['mouth']['up']), ml=t(data['mouth']['low']), mk=t([math.log(data['mouth']['k'])]))
        if not b: self.P['b'] = torch.zeros((0, 9), requires_grad=True)
        self.eye = data['eyes']['at']; self.R = data['eyes']['r']; self.layout()
    def layout(self):
        s, b = self.data['shapes'], self.data['bumps']; pe = [k for k, i in enumerate(self.e) if s[i]['s'] == 'pair']; pc = [k for k, i in enumerate(self.c) if s[i]['s'] == 'pair']
        self.pe, self.pc = torch.tensor(pe, dtype=torch.long), torch.tensor(pc, dtype=torch.long); self.me = torch.tensor([s[i]['s'] == 'mid' for i in self.e]); self.mc = torch.tensor([s[i]['s'] == 'mid' for i in self.c], dtype=torch.bool)
        self.pb = torch.tensor([k for k, x in enumerate(b) if x['s'] == 'pair'], dtype=torch.long); self.mb = torch.tensor([x['s'] == 'mid' for x in b], dtype=torch.bool)
        ne, nc = len(self.e), len(self.c); at = {}
        for k, i in enumerate(self.e): at[i] = [k]
        for q, k in enumerate(pe): at[self.e[k]].append(ne + q)
        off = ne + len(pe)
        for k, i in enumerate(self.c): at[i] = [off + k]
        for q, k in enumerate(pc): at[self.c[k]].append(off + nc + q)
        self.at = at
    def ell(self, p, v):
        M = turn(v[:, 6:9]); q = torch.einsum('nij,mnj->mni', M, p[:, None] - v[None, :, :3]); r = v[:, 3:6].abs().clamp_min(.4); return q / r, q, r
    def shapes(self, p):
        P = self.P; e = torch.where(self.me[:, None], P['e'] * MID_E, P['e']); e = torch.cat([e, e[self.pe] * FLIP_E]); u, q, r = self.ell(p, e)
        k0 = u.pow(2).sum(-1).clamp_min(1e-9).sqrt(); k1 = (u / r).pow(2).sum(-1).clamp_min(1e-12).sqrt(); out = [k0 * (k0 - 1) / k1]
        if len(self.c):
            c = torch.where(self.mc[:, None], P['c'] * MID_C, P['c']); c = torch.cat([c, c[self.pc] * FLIP_C]); a, b, r1, r2 = c[:, :3], c[:, 3:6], c[:, 6].abs(), c[:, 7].abs()
            ba = b - a; l2 = (ba * ba).sum(-1).clamp_min(1e-3); rr = r1 - r2; a2 = (l2 - rr * rr).clamp_min(1e-2); il2 = 1 / l2; pa = p[:, None] - a; y = (pa * ba).sum(-1); z = y - l2
            x2 = (pa * l2[:, None] - ba * y[..., None]).pow(2).sum(-1).clamp_min(1e-9); y2 = y * y * l2; z2 = z * z * l2; k = torch.sign(rr) * rr * rr * x2
            d1 = (x2 + z2).sqrt() * il2 - r2; d2 = (x2 + y2).sqrt() * il2 - r1; d3 = ((x2 * a2 * il2).sqrt() + y * rr) * il2 - r1
            out.append(torch.where(torch.sign(z) * a2 * z2 > k, d1, torch.where(torch.sign(y) * a2 * y2 < k, d2, d3)))
        return torch.cat(out, 1).unbind(1)
    def lids(self, p, f):
        P = self.P; k = P['lidk'].exp(); hill = 0.
        for side in (1., -1.):
            o = torch.stack([p[:, 0], p[:, 1], p[:, 2] * side - self.eye], -1); rho = o.pow(2).sum(-1).clamp_min(1e-3).sqrt(); s = (o[:, 2] / rho).clamp(-1, 1); el = torch.atan2(o[:, 1], o[:, 0].clamp_min(.5)); S = torch.stack([s ** i for i in range(POLY)], -1)
            sh = P['shell']; ball = rho - (self.R + S[:, :5] @ sh[:5] + el * (sh[5] + sh[6] * s) + el * el * sh[7]); ball = torch.maximum(ball, 4 - o[:, 0]); f = smin(f, ball, k[0])
            u, l = S @ P['up'], S @ P['low']; fo = P['fold']; w = torch.exp(-((el - S[:, :5] @ P['crease']) / fo[1]).pow(2)) * torch.exp(-((s - fo[2]) / fo[3]).pow(4)) * torch.exp(-((rho - self.R - 2) / 6).pow(2)); hill = hill + fo[0] * w
            g = smin(u - el, el - l, .06) * self.R; g = torch.minimum(g, o[:, 0]); f = smax(f, g, k[1])
        return f + hill
    def mouth(self, p, f):
        P = self.P; Z = torch.stack([(p[:, 2] / 25).pow(2 * i) for i in range(4)], -1); g = smin(Z @ P['mu'] - p[:, 1], p[:, 1] - Z @ P['ml'], torch.tensor(.6)); return smax(f, torch.minimum(g, p[:, 0] - 8), P['mk'].exp())
    def bumps(self, p):
        P = self.P
        if not len(P['a']): return 0.
        v = torch.where(self.mb[:, None], P['b'] * MID_E, P['b']); v = torch.cat([v, v[self.pb] * FLIP_E]); a = torch.cat([P['a'], P['a'][self.pb]]); u, _, _ = self.ell(p, v); return torch.exp(-u.pow(2).sum(-1).clamp_max(60)) @ a
    def __call__(self, p):
        d = self.shapes(p); k = self.P['k'].exp(); f = None; s = self.data['shapes']
        for i, x in enumerate(s):
            if x.get('after'): continue
            f = self.join(f, x, d, i, k[i])
        f = self.lids(p, f) + self.bumps(p)
        for i, x in enumerate(s):
            if x.get('after'): f = self.join(f, x, d, i, k[i])
        return self.mouth(p, f)
    def join(self, f, x, d, i, k):
        q = self.at[i]; v = d[q[0]] if len(q) == 1 else smin(d[q[0]], d[q[1]], k)
        if f is None: return v
        return smin(f, v, k) if x['o'] == '+' else smax(f, -v, k)
    def write(self):
        r = lambda t: [round(float(v), 4) for v in t]; s, b, P, d = self.data['shapes'], self.data['bumps'], self.P, self.data
        e = torch.where(self.me[:, None], P['e'] * MID_E, P['e']); c = torch.where(self.mc[:, None], P['c'] * MID_C, P['c'])
        for k, i in enumerate(self.e): s[i]['v'] = r(e[k])
        for k, i in enumerate(self.c): s[i]['v'] = r(c[k])
        for i, x in enumerate(s): x['k'] = round(float(P['k'][i].exp()), 4)
        for i, x in enumerate(b): x['v'] = r(P['b'][i] * (MID_E if x['s'] == 'mid' else 1)); x['a'] = round(float(P['a'][i]), 4)
        d['lids'] = dict(up=r(P['up']), low=r(P['low']), shell=r(P['shell']), crease=r(P['crease']), fold=r(P['fold']), k=r(P['lidk'].exp())); d['mouth'] = dict(up=r(P['mu']), low=r(P['ml']), k=round(float(P['mk'].exp()), 4)); return d

def load(path): return Head(json.load(open(path)))

def grad(f, p, graph=False):
    if not p.requires_grad: p = p.detach().requires_grad_(True)
    d = f(p); return d, torch.autograd.grad(d.sum(), p, create_graph=graph)[0]

def march(f, cam, w, h, rays, steps=110, scale=.8, near=600, chunk=60000, pads=()):
    """Sphere tracing on the CPU. Returns depth along the view way, and normals."""
    d, k = rays(cam, w, h); d = torch.tensor(d.reshape(-1, 3), dtype=D); o = torch.tensor(cam['eye'], dtype=D); mid = torch.tensor([-60., -40., 0.]); b = ((mid - o) * d).sum(-1); q = b * b - ((mid - o).pow(2).sum() - 165. ** 2)
    t = torch.where(q > 0, b - q.clamp_min(0).sqrt(), torch.full_like(b, 1e9)); end = b + q.clamp_min(0).sqrt(); live = torch.nonzero(q > 0)[:, 0]; hit = torch.zeros_like(q, dtype=torch.bool)
    with torch.no_grad():
        for i in range(steps):
            if not len(live): break
            v = torch.cat([f(o + t[c, None] * d[c]) for c in live.split(chunk)]); t[live] += v * scale; done = v.abs() < .02; hit[live[done]] = True; live = live[~done & (t[live] < end[live])]
        hit[live] = True
    N = torch.zeros_like(d); idx = torch.nonzero(hit)[:, 0]
    for c in idx.split(20000): g = grad(f, o + t[c, None] * d[c])[1]; N[c] = g / g.norm(dim=-1, keepdim=True)
    z = torch.where(hit, t * (d @ torch.tensor(cam['fw'], dtype=D)), torch.full_like(t, float('inf'))); return z.reshape(h, w).double().numpy(), N.reshape(h, w, 3).double().numpy()
