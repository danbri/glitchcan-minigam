#!/usr/bin/env python3
"""3D points to BVH (centimetres, y up, the camera at +z, one BVH frame for each film picture).

  python3 bvh.py --clip DATA_DIR [--shot s04]

The BVH has constant bone lengths by construction. Twist of the upper arm, forearm, thigh and shank round
their own axis is NOT measured: each limb bone has the smallest rotation from its parent that points it right.
"""
import argparse, glob, json, os
import numpy as np
from lift3d import I
DT = 15 / 8 / 29.97
def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def frame(x, y):            # x exact, y as near as possible; columns are the axes
    x = unit(x); y = unit(y - (y * x).sum(-1, keepdims=True) * x); return np.stack([x, y, np.cross(x, y)], -1)
def swing(a, b):            # smallest rotation a -> b
    a, b = unit(a), unit(b); v = np.cross(a, b); c = (a * b).sum(-1)[:, None, None]; K = np.zeros((len(a), 3, 3))
    K[:, 0, 1], K[:, 0, 2], K[:, 1, 0], K[:, 1, 2], K[:, 2, 0], K[:, 2, 1] = -v[:, 2], v[:, 1], v[:, 2], -v[:, 0], -v[:, 1], v[:, 0]
    return np.eye(3) + K + K @ K / np.maximum(1 + c, 1e-3)
def zxy(R):                 # R = Rz Rx Ry, degrees
    x = np.arcsin(np.clip(R[:, 2, 1], -1, 1)); return np.degrees(np.stack([np.arctan2(-R[:, 0, 1], R[:, 1, 1]), x, np.arctan2(-R[:, 2, 0], R[:, 2, 2])], 1))
def convert(X, L):
    g = lambda n: X[:, I[n]]; mid = lambda n: (g('left_' + n) + g('right_' + n)) / 2; pel, neck = mid('hip'), mid('shoulder'); trunk = float(np.median(np.linalg.norm(neck - pel, axis=1)))
    J = []                  # name, parent, offset (m), global rotation, end offset
    hx = g('left_hip') - g('right_hip'); sx = g('left_shoulder') - g('right_shoulder')
    Rh = frame(hx, neck - pel); cj = pel + Rh[:, :, 1] * trunk / 2; Rc = frame(sx, neck - cj)
    J.append(['Hips', None, np.zeros(3), Rh, None]); J.append(['Chest', 0, np.array([0, trunk / 2, 0]), Rc, None])
    ear = mid('ear'); hd = float(np.median(np.linalg.norm(ear - neck, axis=1)))
    Rn = swing(Rc[:, :, 1], ear - neck) @ Rc; z = g('nose') - ear; x = g('left_ear') - g('right_ear'); Re = frame(x, np.cross(z, x))
    J.append(['Neck', 1, np.array([0, trunk / 2, 0]), Rn, None]); J.append(['Head', 2, np.array([0, hd, 0]), Re, np.array([0, .12, 0])])
    for s, q in (('Left', 1), ('Right', -1)):
        l = s.lower() + '_'
        a, b, c = g(l + 'shoulder'), g(l + 'elbow'), g(l + 'wrist'); ax = np.array([q, 0, 0.])
        R1 = swing(Rc @ ax, b - a) @ Rc; R2 = swing(R1 @ ax, c - b) @ R1; k = len(J)
        J.append([s + 'Arm', 1, np.array([q * L['shoulders'] / 2, trunk / 2, 0]), R1, None]); J.append([s + 'ForeArm', k, ax * L['uarm'], R2, ax * L['farm']])
        a, b, c, t = g(l + 'hip'), g(l + 'knee'), g(l + 'ankle'), g(l + 'big_toe'); ax = np.array([0, -1., 0])
        R1 = swing(Rh @ ax, b - a) @ Rh; R2 = swing(R1 @ ax, c - b) @ R1; k = len(J)
        J.append([s + 'UpLeg', 0, np.array([q * L['hips'] / 2, 0, 0]), R1, None]); J.append([s + 'Leg', k, ax * L['thigh'], R2, None])
        to = np.array([0, -.35, .94]) * L['ankle_toe']; J.append([s + 'Foot', k + 1, ax * L['shank'], swing(R2 @ to, t - c) @ R2, to])
    # forward kinematics, to measure what the constant lengths cost
    P = {0: pel}
    for i, (n, p, o, R, e) in enumerate(J):
        if p is not None: P[i] = P[p] + J[p][3] @ o
    nm = {j[0]: i for i, j in enumerate(J)}; er = []
    for s in ('Left', 'Right'):
        l = s.lower() + '_'
        for b, q in (('Arm', 'shoulder'), ('ForeArm', 'elbow'), ('UpLeg', 'hip'), ('Leg', 'knee'), ('Foot', 'ankle')): er.append(np.linalg.norm(P[nm[s + b]] - g(l + q), axis=1))
    return J, pel, float(np.sqrt(np.mean(np.square(er))))
def write(fn, J, root):
    ch = {i: [k for k, j in enumerate(J) if j[1] == i] for i in range(len(J))}; order = []; o = ['HIERARCHY']
    def rec(i, d):
        n, p, off, R, e = J[i]; t = '  ' * d; order.append(i)
        o.extend([f"{t}{'ROOT' if p is None else 'JOINT'} {n}", t + '{', f"{t}  OFFSET %.3f %.3f %.3f" % tuple(off * 100),
                  t + ('  CHANNELS 6 Xposition Yposition Zposition Zrotation Xrotation Yrotation' if p is None else '  CHANNELS 3 Zrotation Xrotation Yrotation')])
        for c in ch[i]: rec(c, d + 1)
        if e is not None: o.extend([t + '  End Site', t + '  {', f"{t}    OFFSET %.3f %.3f %.3f" % tuple(e * 100), t + '  }'])
        o.append(t + '}')
    rec(0, 0); T = len(root); A = [root * 100]
    for i in order:
        R = J[i][3] if J[i][1] is None else np.swapaxes(J[J[i][1]][3], 1, 2) @ J[i][3]; A.append(zxy(R))
    A = np.concatenate(A, 1); o += ['MOTION', f'Frames: {T}', f'Frame Time: {DT:.7f}'] + [' '.join('%.2f' % v for v in r) for r in A]
    open(fn, 'w').write('\n'.join(o) + '\n')
def main():
    p = argparse.ArgumentParser(); p.add_argument('--clip', required=True); p.add_argument('--shot', default='s'); a = p.parse_args(); os.makedirs(f'{a.clip}/bvh', exist_ok=True)
    for f in sorted(glob.glob(f'{a.clip}/pose3d/{a.shot}*.npz')):
        z = np.load(f); L = json.loads(str(z['stats']))['bone_lengths_m']; J, root, e = convert(z['xyz'].astype(float), L); n = os.path.basename(f)[:-4]
        write(f'{a.clip}/bvh/{n}.bvh', J, root); print(n, len(root), 'frames; rms of BVH joints against the 3D points %.1f mm' % (1000 * e))
if __name__ == '__main__': main()
