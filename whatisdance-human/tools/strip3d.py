#!/usr/bin/env python3
"""Pictures of the 3D skeletons on a plain background: from the film camera, from the side and from above.
Thick line: seen. Thin line: inferred under cloth. Grey: guess or no data. Red ring: foot contact.

  python3 strip3d.py --clip DATA_DIR --shot s04 --n 10 [--from A --to B] [--persons p1,p2] --out FILE
"""
import argparse, glob, json
import cv2, numpy as np
from lift3d import J, I
E = [(0,2),(2,4),(1,3),(3,5),(0,1),(6,7),(0,6),(1,7),(6,8),(8,10),(7,9),(9,11),(10,15),(11,16),(10,17),(11,18),(12,13),(12,14)]
COL = [(80,200,255),(120,255,120),(255,160,80),(220,120,255),(120,220,220),(200,200,90)]
def main():
    p = argparse.ArgumentParser(); p.add_argument('--clip', required=True); p.add_argument('--shot', required=True); p.add_argument('--out', required=True)
    p.add_argument('--n', type=int, default=10); p.add_argument('--from', dest='a', type=int); p.add_argument('--to', dest='b', type=int); p.add_argument('--persons'); a = p.parse_args()
    Z = []
    for f in sorted(glob.glob(f'{a.clip}/pose3d/{a.shot}_*.npz')):
        if a.persons and f[:-4].split('_')[-1] not in a.persons.split(','): continue
        z = np.load(f); Z.append({k: z[k] for k in z.files})
    A = a.a or min(z['picture'][0] for z in Z); B = a.b or max(z['picture'][-1] for z in Z)
    al = np.concatenate([z['xyz'][(z['picture'] >= A) & (z['picture'] <= B)].reshape(-1, 3) for z in Z]); c = (np.percentile(al, 1, 0) + np.percentile(al, 99, 0)) / 2
    ext = np.percentile(al, 99, 0) - np.percentile(al, 1, 0); S = 230 / max(ext[0], 2.2, ext[2] * .9); W = 260; cols = []
    for k in np.unique(np.linspace(A, B, a.n).round().astype(int)):
        t = np.full((3 * W, W, 3), 24, np.uint8)
        for v, (u, w, su, sw) in enumerate([(0, 1, 1, -1), (2, 1, -1, -1), (0, 2, 1, 1)]):   # front; side seen from the right of the picture, camera at the left; above, camera at the bottom
            o = np.array([W / 2, v * W + W / 2 + (60 if v < 2 else 0)]); m = np.array([c[u], .9 if w == 1 else c[2]])
            if v < 2: y = int(o[1] + .9 * S); cv2.line(t, (0, y), (W, y), (80, 80, 80), 1)
            for i, z in enumerate(Z):
                q = k - z['picture'][0]
                if q < 0 or q >= len(z['picture']): continue
                X = z['xyz'][q]; P = np.stack([(X[:, u] - m[0]) * su, (X[:, w] - m[1]) * sw], 1) * S + o
                for x, y in E:
                    l = max(z['level'][q, x], z['level'][q, y]); g = z['supported'][q, x] and z['supported'][q, y]
                    cv2.line(t, tuple(P[x].astype(int)), tuple(P[y].astype(int)), COL[i % 6] if g else (130, 130, 130), 1 if l >= 2 or not g else 2, cv2.LINE_AA)
                    if y % 2 == 1 and y < 12: cv2.circle(t, tuple(P[y].astype(int)), 2, (255, 255, 255), -1)
                for sd in (0, 1):
                    if z['contact'][q, sd]: cv2.circle(t, tuple(P[15 + sd].astype(int)), 4, (80, 80, 255), 1)
            cv2.line(t, (0, v * W), (W, v * W), (60, 60, 60), 1)
        cv2.putText(t, str(k), (4, 14), 0, .45, (255, 255, 255), 1); t[:, -1] = 60; cols.append(t)
    im = np.hstack(cols)
    for v, n in enumerate(('front', 'side (camera at left)', 'above (camera below)')): cv2.putText(im, n, (4, v * W + 32), 0, .45, (200, 200, 200), 1)
    cv2.imwrite(a.out, im)
if __name__ == '__main__': main()
