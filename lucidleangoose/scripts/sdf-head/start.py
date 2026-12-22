"""The hand-made first head: python3 scripts/sdf-head/start.py <target folder> <head.json>. Places read from the profile and the front picture of the target."""
import json, sys, numpy as np
from common import Target
T = Target(sys.argv[1]); I = T.info; p = T.pose('rest'); eye, R = T.eyes[1]
S = []
def e(name, side, op, k, c, r, rot=(0, 0, 0), g='head', **q): S.append(dict(n=name, t='e', s=side, o=op, k=k, v=[*map(float, c), *map(float, r), *map(float, rot)], g=g, **q))
def c(name, side, op, k, a, b, r1, r2, g='head', **q): S.append(dict(n=name, t='c', s=side, o=op, k=k, v=[*map(float, a), *map(float, b), float(r1), float(r2)], g=g, **q))
e('skull', 'mid', '+', 20, (-70, 28, 0), (99, 83, 80))
e('forehead', 'mid', '+', 25, (-20, 35, 0), (50, 50, 55))
e('temple', 'pair', '+', 25, (-45, 5, 45), (45, 40, 30))
c('neck', 'mid', '+', 25, (-90, -60, 0), (-100, -230, 0), 46, 56, 'neck')
e('nape', 'mid', '+', 25, (-115, -30, 0), (45, 45, 50), g='neck')
c('sternomastoid', 'pair', '+', 14, (-88, -55, 55), (-55, -200, 18), 9, 9, 'neck')
e('throat', 'mid', '+', 20, (-55, -135, 0), (30, 40, 25), g='neck')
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
e('ear', 'pair', '+', 5, (-88, -28, 83), (17, 31, 5), (0, -.45, .15), g='ear')
c('helix top', 'pair', '+', 3, (-75, -8, 84), (-95, -2, 93), 3, 3, 'ear')
c('helix back', 'pair', '+', 3, (-95, -2, 93), (-100, -35, 92), 3, 3, 'ear')
e('lobe', 'pair', '+', 5, (-83, -55, 80), (9, 9, 5), g='ear')
e('concha', 'pair', '-', 4, (-85, -30, 88), (9, 13, 6), g='ear')
e('tragus', 'pair', '+', 3, (-73, -32, 78), (5, 7, 4), g='ear')
def curve(k, axis):
    q = p[I[k]]; q = q[q[:, 2] > 0] if q[:, 2].mean() > 0 else q[q[:, 2] < 0] * [1, 1, -1]; o = q - [0, 0, eye[2]]; s = o[:, 2] / np.linalg.norm(o, axis=1); el = np.arctan2(o[:, 1], o[:, 0]); m = (s > -.7) & (s < .93); return [float(v) for v in np.polynomial.polynomial.polyfit(np.r_[s[m], 1.0, -.80], np.r_[el[m], *axis], 6)]
Z = lambda ids: [float(v) for v in np.polynomial.polynomial.polyfit((p[ids][:, 2] / 25) ** 2, p[ids][:, 1], 3)]
head = dict(note='Ana, analytic head. Made by scripts/sdf-head; mm from the middle between the eyes. See docs/people-body/sdf-head.md', eyes=dict(at=float(abs(eye[2])), r=float(R)), hinge=[float(v) for v in T.hinge], shapes=S,
            lids=dict(up=curve('lashU', (-.45, -.2)), low=curve('lashL', (-.1, -.05)), shell=[.6, 0, .3, 0, 0, 0, 0, 0], crease=[.75, .05, -.3, 0, 0], fold=[.5, .09, .15, .8], k=[3, .8]), mouth=dict(up=Z(I['lipU']), low=Z(I['lipL']), k=.8), bumps=[])
json.dump(head, open(sys.argv[2], 'w')); print(len(S), 'shapes', head['lids'], head['mouth'])
