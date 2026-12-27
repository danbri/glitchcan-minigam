"""Depth of the muscles under the analytic skin in poses: python3 scripts/layers/muscles-posed.py <folder of the body> <folder of muscles-posed.mjs> <head.json> [least depth mm, 4] [pose ...]
For each pose: share of the surface points nearer to the skin than the least depth, points out of the skin, and the worst places (muscle, depth, place in the pose, place at rest, mm); neck, hands and head are left out; places within 40 mm of a worse one at rest are left out."""
import json, sys, numpy as np
sys.path.insert(0, sys.argv[1] + '/scripts/sdf-body')
from look import Body
need = float(sys.argv[4]) if len(sys.argv) > 4 else 4.
for name in (sys.argv[5:] or 'arm0 arm90 arm120 arm150 arm160 knee sit bend overhead'.split()):
    B = Body(json.load(open(sys.argv[2] + '/%s.json' % name)), sys.argv[3], 0); P = []; who = []
    for g, l in json.load(open(sys.argv[2] + '/%s-points.json' % name)).items():
        if l: a = np.array(l, float).reshape(-1, 6); P.append(a); who += [g] * len(a)
    P = np.concatenate(P); who = np.array(who); ok = (P[:, 4] < 1420) & ((np.abs(P[:, 5]) < 170) | (P[:, 4] > 870)); P, who = P[ok], who[ok]; d = -B(P[:, :3])[0]; print('%s: %d points; nearer than %g mm: %.2f %%; out of the skin: %d; least depth %.1f mm' % (name, len(P), need, 100 * (d < need).mean(), (d < 0).sum(), d.min()))
    kept = []
    for i in np.argsort(d):
        if d[i] >= need or len(kept) == 10: break
        if any(np.linalg.norm(P[i, 3:] - P[j, 3:]) < 40 for j in kept): continue
        kept.append(i); near = np.linalg.norm(P[:, 3:] - P[i, 3:], axis=1) < 40; print('   %-20s %6.1f mm  pose %s  rest %s  points round it under the limit: %d' % (who[i], d[i], P[i, :3].round().astype(int).tolist(), P[i, 3:].astype(int).tolist(), (near & (d < need)).sum()))
