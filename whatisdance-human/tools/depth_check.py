#!/usr/bin/env python3
"""An independent check of depth: where two persons hold hands, their wrists must be near each other in 3D.

  python3 depth_check.py --clip DATA_DIR --shot s04 --a p2:right --b p1:left --from 655 --to 664

Nothing in the fit knows about the touch, so the distance along the line of sight is a real depth error
(two wrists of holding hands are about 5 to 15 cm apart).
"""
import argparse
import numpy as np
from lift3d import I
def main():
    p = argparse.ArgumentParser()
    for q in ('--clip', '--shot', '--a', '--b'): p.add_argument(q, required=True)
    p.add_argument('--from', dest='f', type=int); p.add_argument('--to', dest='t', type=int); p.add_argument('--folder', default='pose3d'); a = p.parse_args(); P = []
    for q in (a.a, a.b):
        n, s = q.split(':'); z = np.load(f'{a.clip}/{a.folder}/{a.shot}_{n}.npz'); k = (z['picture'] >= a.f) & (z['picture'] <= a.t); P.append(z['xyz'][k][:, I[s + '_wrist']])
    d = P[0] - P[1]; print(a.shot, a.a, a.b, f'pictures {a.f}-{a.t}', 'median across %.2f m, height %.2f m, depth %+.2f m (rms %.2f)' % (np.median(np.abs(d[:, 0])), np.median(np.abs(d[:, 1])), np.median(d[:, 2]), np.sqrt((d[:, 2] ** 2).mean())))
if __name__ == '__main__': main()
