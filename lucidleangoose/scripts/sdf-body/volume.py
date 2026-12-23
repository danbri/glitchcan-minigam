"""Volume of the analytic body in a pose against the rest pose: python3 scripts/sdf-body/volume.py <head.json> <rest.json> <pose.json> ... [step mm]
Whole body, trunk alone, and balls round a joint: the same length of limb on both sides of it in each pose, so the numbers can be compared. Knee 160 mm and elbow 120 mm: that limb alone. Hip 160 mm: trunk and that leg. Shoulder 130 mm: trunk and that arm. Also the lowest point of each foot."""
import copy, json, sys, numpy as np
from look import Body
step = float(sys.argv.pop()) if sys.argv[-1].replace('.', '').isdigit() else 7.
def grid(lo, hi, s): return np.stack(np.meshgrid(*[np.arange(a, b, s) for a, b in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3)
def inside(B, g, s): d = np.concatenate([B(q)[0] for q in np.array_split(g, max(1, len(g) // 400000))]); return np.clip(.5 - d / s, 0, 1)
def of(f):
    D = json.load(open(f)); B = Body(D, sys.argv[1], 0); lo, hi = np.minimum(B.lo, -200), np.maximum(B.hi, 200); out = {'whole body, l': inside(B, grid(lo, hi, step), step).sum() * step ** 3 / 1e6}
    d = copy.deepcopy(D); [l.update(box=[[[9e3] * 3, [9.1e3] * 3]] * 2) for l in d['limbs']]; b = Body(d, None, 0); out['trunk alone, l'] = inside(b, grid(lo, hi, step), step).sum() * step ** 3 / 1e6
    for n, p in D['places'].items():
        joint, _, side = n.partition(' '); side = side == 'left'; trunk, limb, R = {'knee': (0, 0, 160), 'elbow': (0, 1, 120), 'hip': (1, 0, 160), 'shoulder': (1, 1, 130)}[joint]
        d = copy.deepcopy(D); away = [[9e3] * 3, [9.1e3] * 3]
        for i, l in enumerate(d['limbs']): l['box'] = [q if i == limb and k == side else away for k, q in enumerate(l['box'])]
        if not trunk: d['box'] = away
        g = grid(np.array(p) - R, np.array(p) + R, 5.); g = g[np.linalg.norm(g - p, axis=1) < R]; out[n + ', l'] = inside(Body(d, None, 0), g, 5.).sum() * 125 / 1e6
    for n, b in zip(('right', 'left'), D['limbs'][0]['box']): g = grid(b[0], [b[1][0], b[0][1] + 60, b[1][2]], 3.); out['sole, ' + n + ', mm'] = g[B(g)[0] < 0][:, 1].min()
    return out
R = of(sys.argv[2]); L = [of(f) for f in sys.argv[3:]]; print('%-26s %8s' % ('', 'rest'), *['%16s' % f.split('/')[-1][:-5] for f in sys.argv[3:]])
for n, v in R.items(): print('%-26s %8.2f' % (n, v), *['%8.2f (%+4.1f%%)' % (l[n], 100 * (l[n] / v - 1)) if 'sole' not in n else '%8.1f         ' % l[n] for l in L])
