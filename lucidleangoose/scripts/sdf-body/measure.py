"""Body measures of the analytic body in the rest pose, mm, beside a table: python3 scripts/sdf-body/measure.py <shapes.json> <head.json>
Girth: the convex hull of a cut through the skin, as a tape lies. Cuts are level; arms are cut across the bone. Bone widths are taken on the skin and are wider than a caliper pressed on bone.
Table: 132 women of 22 to 33 years, read at 1763 mm, with one standard deviation: docs/people-body/adult-measurements.md (Heinz, Peterson, Johnson, Kerk 2003). The neck is cut across its line, which leans 22 degrees forward. The upper arm was measured bent and tense."""
import json, sys, numpy as np
from look import Body, ORIGIN
B = Body(json.load(open(sys.argv[1])), sys.argv[2], wear=0)
TABLE = {'shoulder width, bone to bone': (382, 15), 'pelvis width': (291, 22), 'hip width': (326, 18), 'chest depth': (181, 19), 'chest width': (269, 17), 'elbow width': (64.5, 3.5), 'wrist width': (51.5, 3), 'knee width': (93.5, 5.5), 'ankle width': (68, 4), 'shoulder girth': (1037, 57), 'chest girth': (883, 55), 'waist girth': (718, 67), 'navel girth': (874, 81), 'hip girth': (990, 60), 'thigh girth': (587, 46), 'upper arm girth': (284, 24), 'forearm girth': (243, 15), 'knee girth': (367, 21), 'calf girth': (361, 24), 'ankle girth': (219, 13), 'wrist girth': (155, 8)}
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
# The arms are taken off for cuts of the trunk, the other leg for cuts of a leg.
import copy
D0 = json.load(open(sys.argv[1]))
def only(limbs): d = copy.deepcopy(D0); [l.update(box=[[[9e3] * 3, [9.1e3] * 3]] * 2) for l in d['limbs'] if l['n'] not in limbs]; return Body(d, sys.argv[2], wear=0)
full, legs = B, only(['leg']); one = copy.deepcopy(D0); [l.update(box=[l['box'][0] if l['n'] == 'leg' else [[9e3] * 3, [9.1e3] * 3], [[9e3] * 3, [9.1e3] * 3]]) for l in one['limbs']]; one = Body(one, sys.argv[2], wear=0); B = legs
TILT = np.radians(22); out['neck girth, level cut'] = round(min(level(y, -20, -4, 110)[0] for y in range(1496, 1524, 6))); put('neck girth', *best(lambda y: cut((-15, y, -8), X * np.cos(TILT) - Y * np.sin(TILT), Z, 110), range(1490, 1530, 4), min)); put('chest girth', *best(lambda y: level(y, 0, 0, 190), range(1240, 1300, 10), max)); put('waist girth', *best(level, range(1060, 1180, 10), min)); out['navel girth'] = round(level(1062)[0]); out['pelvis width'] = round(level(1030)[2]); put('hip girth', *best(lambda y: level(y, 0, 0, 215), range(880, 960, 10), max));
q = level(1290, 0, 0, 190); out['chest width'] = round(q[2]); X0 = np.arange(-200, 200, .5); q = X0[B(np.stack([X0, X0 * 0 + 1262, X0 * 0], 1))[0] < 0]; out['chest depth'] = round(np.ptp(q)) # from the spine to the breast bone, in the middle
def leg_(y, x=-5, z=88, far=92): return cut((x, y, z), X, Z, far)
B = one; put('thigh girth', max(leg_(y, -3, 91, 130)[0] for y in range(760, 786, 8)))
put('knee girth', leg_(511)[0]); out['knee width'] = round(leg_(505)[2]); put('calf girth', *best(leg_, range(300, 440, 12), max)); put('ankle girth', *best(lambda y: leg_(y, -8, 78, 80), range(100, 200, 8), min)); out['ankle width'] = round(level(86, 0, 77, 70)[2]); B = full
sh, el, wr = (-9, 1379, 184), (-21, 1101, 225), (-18, 864, 235); put('upper arm girth', across(sh, el, .5)); put('forearm girth', max(across(el, wr, t) for t in (.12, .2, .28))); put('wrist girth', across(el, wr, .95)); out['shoulder girth'] = round(max(level(y, 0, 0, 260)[0] for y in range(1310, 1370, 10)))
out['shoulder width, bone to bone'] = round(2 * (sh[2] + 8.4)) # the tip of her shoulder blade lies 8.4 mm outside the joint (bones of the figure, at rest); not read from the skin
def extent(lo, hi, k, step=2.):
    g = np.stack(np.meshgrid(*[np.arange(a, b, step) for a, b in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3); q = g[B(g)[0] < 0]; return q[:, k].max() - q[:, k].min()
out['foot length'] = round(extent((-120, -10, 20), (240, 60, 150), 0)); out['shoulder width'] = round(extent((-90, 1240, -300), (90, 1400, 300), 2, 4.)); top = np.arange(1650, 1850, 1.); crown = max(top[B(np.stack([top * 0 + x, top, top * 0 - 12.5], 1))[0] < 0].max(initial=0) for x in range(-60, 60, 6)); chin = ORIGIN[1] - 125
out['stature'] = round(crown); out['head height (chin to crown)'] = round(crown - chin)
if len(sys.argv) > 3: json.dump({k: float(v) for k, v in out.items()}, open(sys.argv[3], 'w'))
print('stature / head height %.2f' % (crown / (crown - chin)))
print('%-30s %5s %6s %5s  %s' % ('', 'body', 'table', 'sd', 'apart, in sd'))
for n, v in out.items(): t = TABLE.get(n); print('%-30s %5d' % (n, v), '%6.0f %5.0f  %+5.1f' % (*t, (v - t[0]) / t[1]) if t else '')
