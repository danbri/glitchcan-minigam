"""The hand-made first head: python3 scripts/sdf-head/start.py <target folder> <head.json>. Places read from the profile and the front picture of the target."""
import json, sys, numpy as np
from common import Target, opening
T = Target(sys.argv[1]); I = T.info; p = T.pose('rest'); eye, R = T.eyes[1]
S = []
def e(name, side, op, k, c, r, rot=(0, 0, 0), g='head', **q): S.append(dict(n=name, t='e', s=side, o=op, k=k, v=[*map(float, c), *map(float, r), *map(float, rot)], g=g, **q))
def c(name, side, op, k, a, b, r1, r2, g='head', **q): S.append(dict(n=name, t='c', s=side, o=op, k=k, v=[*map(float, a), *map(float, b), float(r1), float(r2)], g=g, **q))
e('skull', 'mid', '+', 20, (-70, 28, 0), (99, 83, 80))
e('forehead', 'mid', '+', 25, (-20, 35, 0), (50, 50, 55))
e('temple', 'pair', '+', 25, (-45, 5, 45), (45, 40, 30))
c('neck', 'one', '+', 20, (-80, -60, 0), (-100, -215, 5), 45, 52, 'neck')
e('nape', 'mid', '+', 25, (-115, -30, 0), (45, 45, 50), g='neck')
e('collar', 'one', '+', 25, (-103, -235, 7), (54, 90, 60), g='neck')
for z, side in ((1, 'right'), (-1, 'left')):
    c('sternomastoid ' + side, 'one', '+', 14, (-88, -60, 50 * z), (-60, -225, 7 + 24 * z), 9, 12, 'neck')
    c('trapezius ' + side, 'one', '+', 20, (-115, -70, 25 * z), (-118, -230, 7 + 40 * z), 20, 20, 'neck')
e('throat', 'one', '+', 20, (-55, -135, 0), (22, 40, 20), g='neck')
e('face', 'mid', '+', 25, (-30, -45, 0), (52, 60, 62), g='face')
c('jaw', 'pair', '+', 22, (-62, -72, 50), (-2, -112, 16), 14, 13, 'jaw', j=1)
e('cheek bone', 'pair', '+', 20, (-10, -28, 42), (26, 18, 24), g='face')
e('cheek', 'pair', '+', 20, (-10, -65, 36), (28, 26, 22), g='face', j=.4)
e('muzzle', 'mid', '+', 16, (6, -72, 0), (26, 24, 30), g='mouth', j=.3)
e('chin', 'mid', '+', 14, (12, -108, 0), (16, 14, 18), g='jaw', j=1)
e('orbit', 'pair', '-', 14, (26, -4, 30), (12, 14, 18), g='eye')
e('brow', 'pair', '+', 12, (17, 19, 28), (12, 7, 24), (0, .3, 0), g='eye')
e('glabella', 'mid', '+', 12, (17, 13, 0), (12, 12, 12), g='nose')
c('nose bridge', 'mid', '+', 9, (20, 2, 0), (42, -29, 0), 8, 8, 'nose')
e('nose tip', 'mid', '+', 7, (43, -34, 0), (9.5, 9, 9.5), g='nose')
e('nose wing', 'pair', '+', 5, (30, -39, 11), (10, 8, 6.5), g='nose')
c('columella', 'mid', '+', 4, (44, -42, 0), (33, -47, 0), 3.5, 3.5, 'nose')
e('nostril', 'pair', '-', 2, (36, -45, 6.5), (7, 6, 3.2), (0, .4, 0), g='nose')
e('philtrum ridge', 'pair', '+', 4, (34, -58, 5), (4, 9, 2.5), g='mouth')
e('upper lip', 'pair', '+', 4, (31, -68, 8), (9, 5.5, 13), (0, .3, 0), g='mouth')
e('lower lip', 'pair', '+', 3, (28, -80, 7), (9.5, 7, 13), (0, .3, 0), g='mouth', j=1)
e('mouth corner', 'pair', '+', 8, (17, -76, 24), (8, 10, 7), g='mouth', j=.5)
e('ear', 'pair', '+', 4, (-86, -26, 83), (14, 25, 6), (0, -.5, .2), g='ear')
e('ear root', 'pair', '+', 6, (-76, -28, 74), (9, 20, 8), g='ear')
e('concha', 'pair', '-', 4, (-83, -33, 91), (8, 11, 9), (0, -.5, .2), g='ear')
e('scapha', 'pair', '-', 3, (-88, -14, 95), (6, 8, 4), (0, -.5, .2), g='ear')
rim = [(-75, -17, 78), (-76.5, -9, 82.5), (-81, -4, 87.5), (-87, -2.5, 91), (-92.5, -6, 93.5), (-96, -13, 94.5), (-97, -22, 94), (-95, -32, 92), (-90, -41, 88)]
for i in range(8): c('helix %d' % (i + 1), 'pair', '+', 3, rim[i], rim[i + 1], 2.6, 2.6, 'ear', **({'link': 1} if i else {})) # each piece starts where the last one ends
e('lobe', 'pair', '+', 4, (-81, -50, 82), (8, 9, 4), (0, -.5, .2), g='ear')
e('tragus', 'pair', '+', 4, (-71, -31, 74), (4, 7, 4), g='ear')
O = opening(T, 'rest'); poly = lambda x, y: [float(v) for v in np.polynomial.polynomial.polyfit(x, y, 6)]
Z = lambda ids: [float(v) for v in np.polynomial.polynomial.polyfit((p[ids][:, 2] / 25) ** 2, p[ids][:, 1], 3)]
head = dict(note='Ana, analytic head. Made by scripts/sdf-head; mm from the middle between the eyes. See docs/people-body/sdf-head.md', eyes=dict(at=float(abs(eye[2])), r=float(R)), hinge=[float(v) for v in T.hinge], shapes=S,
            lids=dict(up=poly(O[:, 0], O[:, 1]), low=poly(O[:, 0], O[:, 2]), shell=[.6, 0, .3, 0, 0, 0, 0, 0], crease=[.75, .05, -.3, 0, 0], fold=[.5, .09, .15, .8], k=[3, .8]), mouth=dict(up=Z(I['lipU']), low=Z(I['lipL']), k=.8), bumps=[])
json.dump(head, open(sys.argv[2], 'w')); print(len(S), 'shapes', head['lids'], head['mouth'])
