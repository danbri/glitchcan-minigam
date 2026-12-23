"""How much of the baked suit changes when one number of the body changes: python3 preview-cost.py <rest.json of shapes.mjs> <bricks.json: size, lo, h, band, map>. No picture. Result: docs/people-body/head-tree.md."""
import copy, json, sys, time, numpy as np
from look import *
data, b = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); size, h = b['size'], b['h'] * 1000; lo = np.array(b['lo']) * 1000; m = np.array(b['map'])
at3 = np.array([(i % size[0], i // size[0] % size[1], i // size[0] // size[1]) for i in np.flatnonzero(m >= 2)]); g = np.stack(np.meshgrid(*[np.arange(9)] * 3, indexing='ij'), -1).reshape(-1, 3)
pts = (lo + (at3[:, None] * 8 + g[None]) * h).reshape(-1, 3).astype(np.float64)
def values(d):
    c = Body(d, None, wear=0); out = np.zeros(len(pts)); who = np.zeros(len(pts), np.int32); t = time.process_time(); c.lib.values(C.addressof(c.c), pts.ctypes.data, len(pts), out.ctypes.data, who.ctypes.data); return out.reshape(-1, 729), time.process_time() - t
was, t = values(data); band = b['band'] * 1000; print(len(at3), 'bricks,', len(pts), 'points,', round(t, 2), 's CPU, one core;', round(t / len(pts) * 1e6, 2), 'us a point')
def test(name, change):
    d = copy.deepcopy(data)
    for p in d['trunk'] + [p for l in d['limbs'] for p in l['parts']]:
        if p['n'] == name:
            for k in ('v', 'w'):
                if p.get(k): change(p, p[k])
            change(p, None)
    now, _ = values(d); clip = lambda v: np.clip(v, -band, band); step = np.abs(clip(now) - clip(was)).max(1); n = int((step > band / 254).sum()); print(f'{name}: {n} bricks, {100 * n / len(at3):.0f} %, largest change {step.max():.1f} mm, {1000 * n * 729 * t / len(pts):.0f} ms CPU')
def radii(p, v):
    if v and p['t'] == 'e': v[3:6] = [x + 4 for x in v[3:6]]
    if v and p['t'] == 'c': v[6] += 4; v[7] += 4
def high(p, v):
    if v is None: p['high'] += 3; p['highw'] = p.get('highw', p['high'] - 3) + 3
def row(p, v):
    if v is None:
        for k in ('tab', 'tabw'):
            if p.get(k): p[k]['rows'][12][2] += 4
for n in ('deltoid, middle', 'heel', 'shoulder blade', 'gluteus maximus'): test(n, radii)
for n in ('biceps', 'knee cap', 'rectus femoris', 'gastrocnemius, inner head', 'lower belly'): test(n, high)
for n in ('trunk', 'thigh and shin', 'upper and fore'): test(n, row)
