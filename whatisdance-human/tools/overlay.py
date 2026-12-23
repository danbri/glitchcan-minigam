#!/usr/bin/env python3
"""Draw the clean 2D skeletons, for a check by eye.

  python3 overlay.py --work DIR --clip DATA_DIR --shot s04 --n 24 [--from A --to B] [--plain] [--raw] --out FILE

With film pictures behind (default) the result must stay outside the repository. --plain draws on a
plain background and may be committed. Full line: seen, dashed: inferred under cloth, grey: guess,
orange: filled over a short gap, red (--raw): low score. White dot: right limb.
"""
import argparse, glob, json
import cv2, numpy as np
from common import load, BONES

COL = [(80, 200, 255), (120, 255, 120), (255, 160, 80), (220, 120, 255), (120, 220, 220), (200, 200, 90)]
def draw(im, z, k, col, scale, raw=False, hands=True):
    i = k - int(z['picture'][0])
    if i < 0 or i >= len(z['picture']): return
    if raw: xy = z['raw_xy'][i]; fl = np.where(z['raw_score'][i] > .3, 1, 3)
    else: xy = z['clean_xy'][i]; fl = z['clean_flag'][i].astype(int)
    lv = z['level'][i]; pt = lambda j: tuple(int(round(v * scale)) for v in xy[j])
    for a, b in BONES:
        if fl[a] and fl[b]:
            v = max(lv[a], lv[b]); c = (120, 120, 120) if v == 3 else (0, 140, 255) if 2 in (fl[a], fl[b]) else (0, 0, 255) if 3 in (fl[a], fl[b]) else col
            if v < 2: cv2.line(im, pt(a), pt(b), c, 2, cv2.LINE_AA)
            else:                                    # dashed: inferred under cloth; grey dashed: guess
                P, Q = np.array(pt(a), float), np.array(pt(b), float); n = max(int(np.hypot(*(Q - P)) // 4), 1)
                for d in range(0, n, 2): cv2.line(im, tuple((P + (Q - P) * d / n).astype(int)), tuple((P + (Q - P) * min(d + 1, n) / n).astype(int)), c, 1, cv2.LINE_AA)
            if b % 2 == 0 and b <= 16 and a % 2 == 0: cv2.circle(im, pt(b), 3, (255, 255, 255), -1)   # white dot: right limb
    if hands:
        for j in range(23, 65):
            if fl[j] == 1: cv2.circle(im, pt(j), 1, col, -1)

def main():
    p = argparse.ArgumentParser()
    for q in ('--work', '--clip', '--shot', '--out'): p.add_argument(q, required=True)
    p.add_argument('--n', type=int, default=24); p.add_argument('--cols', type=int, default=6); p.add_argument('--scale', type=float, default=.7)
    p.add_argument('--from', dest='a', type=int); p.add_argument('--to', dest='b', type=int); p.add_argument('--plain', action='store_true'); p.add_argument('--raw', action='store_true')
    a = p.parse_args(); s = [x for x in json.load(open(f'{a.clip}/shots.json'))['shots'] if x['id'] == a.shot][0]
    A, B = a.a or s['from'], a.b or s['to']; Z = [np.load(f) for f in sorted(glob.glob(f'{a.clip}/pose2d/{a.shot}_*.npz'))]
    Z = [{k: z[k] for k in z.files} for z in Z]; F = None if a.plain else load(a.work, A, B); r = []
    for k in np.unique(np.linspace(A, B, a.n).round().astype(int)):
        im = np.full((int(480 * a.scale), int(640 * a.scale), 3), 24, np.uint8) if a.plain else cv2.cvtColor(cv2.resize(F[k - A], None, fx=a.scale, fy=a.scale, interpolation=cv2.INTER_AREA), cv2.COLOR_GRAY2BGR)
        for i, z in enumerate(Z): draw(im, z, k, COL[i % len(COL)], a.scale, a.raw)
        cv2.putText(im, str(k), (4, 16), 0, .5, (0, 0, 0), 3); cv2.putText(im, str(k), (4, 16), 0, .5, (255, 255, 255), 1); r.append(im)
    while len(r) % a.cols: r.append(np.zeros_like(r[0]))
    cv2.imwrite(a.out, np.vstack([np.hstack(r[q:q + a.cols]) for q in range(0, len(r), a.cols)]))
if __name__ == '__main__': main()
