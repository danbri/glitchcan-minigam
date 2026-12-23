#!/usr/bin/env python3
"""True camera speed from a leap: in the air the pelvis falls with g, so the curve of its path gives the time of one picture.

  python3 leap.py --work DIR --clip DATA_DIR --shot s04 --person p2 --from 734 --to 740

Uses the RAW 2D pelvis (no smoothing) in the reference picture and the scale at the depth of the 3D fit.
"""
import argparse, json
import numpy as np
from track import warp
def main():
    p = argparse.ArgumentParser()
    for q in ('--work', '--clip', '--shot', '--person'): p.add_argument(q, required=True)
    p.add_argument('--from', dest='f', type=int); p.add_argument('--to', dest='t', type=int); a = p.parse_args()
    z = np.load(f'{a.clip}/pose2d/{a.shot}_{a.person}.npz'); h = np.load(f'{a.work}/work/cam_{a.shot}.npz'); G = json.load(open(f'{a.clip}/ground_{a.shot}.json')); y3 = np.load(f'{a.clip}/pose3d/{a.shot}_{a.person}.npz')
    for d in (-1, 0, 1):
        k = np.arange(a.f - (d > 0), a.t + 1 + (d > 0)) if d >= 0 else np.arange(a.f + 1, a.t); i = k - z['picture'][0]
        x = warp(np.linalg.inv(h['H'][k - int(h['start'])]), z['raw_xy'][i])
        for n, j in (('hips', [11, 12]), ('hips and shoulders', [11, 12, 5, 6])):
            y = x[:, j, 1].mean(1); zc = G['focal_px']; X = y3['xyz'][k - y3['picture'][0]]; dep = -X[:, 6:8, 2].mean(1)
            m = -y * dep / zc; g = np.isfinite(m); c = np.polyfit(k[g] - k.mean(), m[g], 2); r = np.std(m[g] - np.polyval(c, k[g] - k.mean()))
            dt = np.sqrt(-2 * c[0] / 9.81) if c[0] < 0 else np.nan
            print(f'{k[0]}-{k[-1]}', '%-20s' % n, 'curve %.4f m per picture^2, rest %.1f cm -> %.1f pictures a second' % (c[0], 100 * r, 1 / dt))
if __name__ == '__main__': main()
