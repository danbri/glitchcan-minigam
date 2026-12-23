"""The dressed mesh as an outer limit: python3 scripts/sdf-body/limit.py <target folder> <shapes.json> <head.json>
For each height: how far the points of the clothes stand outside the analytic skin (mm; less than 0: the skin comes through), and the distance of bare mesh skin (hands, forearms) to it."""
import json, sys, numpy as np
from look import Body
D = sys.argv[1] + '/'; P = np.fromfile(D + 'pos.f32', 'f4').reshape(-1, 3).astype(float) * 1000; F = np.fromfile(D + 'flesh.f32', 'f4'); T = np.fromfile(D + 'tri.u32', 'u4').reshape(-1, 3); G = np.fromfile(D + 'group.i8', 'i1'); hair = np.zeros(len(P), bool); hair[T[G >= 8].ravel()] = 1
bone = np.fromfile(D + 'bone.u8', 'u1').reshape(-1, 6); wt = np.fromfile(D + 'wt.f32', 'f4').reshape(-1, 6); main = bone[np.arange(len(P)), wt.argmax(1)]
B = Body(json.load(open(sys.argv[2])), sys.argv[3], 0); d, _ = B(P); arm = np.isin(main, [2, 3, 4, 8, 9]) | (main >= 17); hand = main >= 45
def say(n, m):
    if m.sum() < 8: return
    q = d[m]; w = P[m][q.argmin()]; print('%-24s n %5d  least %6.1f at %s  5 %% %6.1f  middle %6.1f  95 %% %6.1f' % (n, m.sum(), q.min(), np.round(w).astype(int), *np.percentile(q, [5, 50, 95])))
for y in range(120, 1440, 80): say('trunk, legs %d' % y, (abs(P[:, 1] - y) < 40) & ~arm & ~hair)
for y in range(900, 1420, 60): say('arm %d' % y, (abs(P[:, 1] - y) < 30) & arm & ~hand & ~hair)
say('hand right', hand & (P[:, 2] > 0)); say('hand left', hand & (P[:, 2] < 0))
