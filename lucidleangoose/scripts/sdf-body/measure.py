"""Body measures of the analytic body, mm: python3 scripts/sdf-body/measure.py <shapes.json> <head.json> [table.json]
Girth: the convex hull of a cut through the skin, as a tape lies. Cuts are level; arms are cut across the bone. table.json: { "source": "...", "values": { "<name>": mm } } is printed beside them.
The body is in the rest pose. No table is in the repository: the values must come from a named source."""
import json, sys, numpy as np
from look import Body, ORIGIN
B = Body(json.load(open(sys.argv[1])), sys.argv[2], wear=0); table = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else None
def h_(q):
    h = []
    for a in q:
        while len(h) > 1 and (h[-1][0] - h[-2][0]) * (a[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (a[0] - h[-2][0]) <= 0: h.pop()
        h.append(a)
    return h[:-1]
def cut(c, u, w, far, n=180):
    """Outline round c in the plane of u and w: the first surface from the middle outwards. Returns girth, size along u, size along w."""
    a = np.arange(n) * 2 * np.pi / n; d = np.cos(a)[:, None] * u + np.sin(a)[:, None] * w; r = np.arange(4, far, 1.5); v = B((np.asarray(c, float) + d[:, None] * r[None, :, None]).reshape(-1, 3))[0].reshape(n, -1)
    i = np.where((v > 0).any(1), (v > 0).argmax(1), len(r) - 1); k = np.arange(n); v0 = v[k, np.maximum(i - 1, 0)]; v1 = v[k, i]; s = r[i] - 1.5 * np.clip(v1 / np.maximum(v1 - v0, 1e-6), 0, 1); q = np.stack([np.cos(a), np.sin(a)], 1) * s[:, None]
    p = sorted(map(tuple, q)); h = np.array(h_(p) + h_(p[::-1])); return np.linalg.norm(h - np.roll(h, 1, 0), axis=1).sum(), np.ptp(q[:, 0]), np.ptp(q[:, 1])
X, Y, Z = np.eye(3); level = lambda y, x=0., z=0., far=260: cut((x, y, z), X, Z, far); out = {}
def across(a, b, t, far=90): a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); w = np.cross(d, X); w /= np.linalg.norm(w); return cut(a + (b - a) * t, np.cross(w, d), w, far)[0]
def put(n, g, *more): out[n] = round(float(g)); [out.__setitem__(n.replace(' girth', '') + k, round(float(v))) for k, v in zip((' depth', ' width'), more)]
best = lambda f, ys, how: how((f(y) for y in ys), key=lambda q: q[0])
put('neck girth', *best(lambda y: level(y, -25, 0, 110), range(1480, 1530, 8), min)); put('chest girth', *best(lambda y: level(y, 0, 0, 175), range(1200, 1300, 12), max)); put('waist girth', *best(level, range(1060, 1180, 10), min)); put('hip girth', *best(lambda y: level(y, 0, 0, 215), range(860, 980, 12), max))
put('thigh girth', *best(lambda y: level(y, -5, 92, 130), range(780, 850, 10), max)); put('knee girth', level(509, -6, 86, 100)[0]); put('calf girth', *best(lambda y: level(y, -15, 86, 100), range(300, 440, 12), max)); put('ankle girth', *best(lambda y: level(y, -8, 78, 80), range(100, 200, 8), min))
sh, el, wr = (-9, 1379, 184), (-21, 1101, 225), (-18, 864, 235); put('upper arm girth', across(sh, el, .5)); put('forearm girth', max(across(el, wr, t) for t in (.12, .2, .28))); put('wrist girth', across(el, wr, .97))
def extent(lo, hi, k, step=2.):
    g = np.stack(np.meshgrid(*[np.arange(a, b, step) for a, b in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3); q = g[B(g)[0] < 0]; return q[:, k].max() - q[:, k].min()
out['foot length'] = round(extent((-120, -10, 20), (240, 60, 150), 0)); out['shoulder width'] = round(extent((-90, 1240, -300), (90, 1400, 300), 2, 4.)); top = np.arange(1650, 1850, 1.); crown = max(top[B(np.stack([top * 0 + x, top, top * 0 - 12.5], 1))[0] < 0].max(initial=0) for x in range(-60, 60, 6)); chin = ORIGIN[1] - 125
out['stature'] = round(crown); out['head height (chin to crown)'] = round(crown - chin); print('stature / head height %.2f' % (crown / (crown - chin)))
if table: print('table:', table['source'])
for n, v in out.items(): t = table and table['values'].get(n); print('%-28s %5d' % (n, v), '%5d  %+5.1f %%' % (t, 100 * (v / t - 1)) if t else '')
