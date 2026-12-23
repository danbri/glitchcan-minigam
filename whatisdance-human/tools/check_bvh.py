#!/usr/bin/env python3
"""Read each BVH file again with a separate small parser and compare the joints with pose3d/.

  python3 check_bvh.py --clip DATA_DIR

Prints the joints, the frames, and the median distance of wrists, knees and ankles to the 3D points.
"""
import argparse, glob, os
import numpy as np
from lift3d import I
def rot(ax, d):
    c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); return np.array({'X': [[1,0,0],[0,c,-s],[0,s,c]], 'Y': [[c,0,s],[0,1,0],[-s,0,c]], 'Z': [[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def read(f):
    t = open(f).read().split(); J = []; st = []; i = 0
    while t[i] != 'MOTION':
        if t[i] in ('ROOT', 'JOINT'): J.append(dict(name=t[i + 1], parent=st[-1] if st else -1, ch=[])); cur = len(J) - 1; i += 2
        elif t[i] == 'End': J.append(dict(name='end of ' + J[st[-1]]['name'], parent=st[-1], ch=[])); cur = len(J) - 1; i += 2
        elif t[i] == '{': st.append(cur); i += 1
        elif t[i] == '}': st.pop(); i += 1
        elif t[i] == 'OFFSET': J[st[-1]]['off'] = np.array(t[i + 1:i + 4], float); i += 4
        elif t[i] == 'CHANNELS': n = int(t[i + 1]); J[st[-1]]['ch'] = t[i + 2:i + 2 + n]; i += 2 + n
        else: i += 1
    n = int(t[i + 2]); dt = float(t[i + 5]); M = np.array(t[i + 6:], float).reshape(n, -1); assert M.shape[1] == sum(len(j['ch']) for j in J); out = np.zeros((n, len(J), 3))
    for k in range(n):
        q = 0; R = []; P = []
        for j in J:
            o = j['off'].copy(); r = np.eye(3)
            for c in j['ch']:
                if c.endswith('position'): o['XYZ'.index(c[0])] = M[k, q]
                else: r = r @ rot(c[0], M[k, q])
                q += 1
            a = j['parent']; P.append(o if a < 0 else P[a] + R[a] @ o); R.append(r if a < 0 else R[a] @ r)
        out[k] = P
    return [j['name'] for j in J], out / 100, dt
def main():
    p = argparse.ArgumentParser(); p.add_argument('--clip', required=True); a = p.parse_args()
    for f in sorted(glob.glob(f'{a.clip}/bvh/*.bvh')):
        n, X, dt = read(f); z = np.load(f"{a.clip}/pose3d/{os.path.basename(f)[:-4]}.npz")['xyz']; assert len(z) == len(X); r = []
        for q in ('wrist', 'knee', 'ankle'):
            d = np.concatenate([np.linalg.norm(X - z[:, None, I[s + q]], axis=2) for s in ('left_', 'right_')]); b = np.median(d, 0); h = len(z); m = [np.linalg.norm(X - z[:, None, I[s + q]], axis=2) for s in ('left_', 'right_')]
            r.append('%s %s' % (q, ' / '.join('%.1f cm (%s)' % (100 * np.median(v, 0).min(), n[int(np.median(v, 0).argmin())]) for v in m)))
        print(os.path.basename(f), len(n), 'joints', len(X), 'frames', dt, 's;', '; '.join(r))
if __name__ == '__main__': main()
