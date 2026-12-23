#!/usr/bin/env python3
"""Plan of the ground, from above: the camera, what it sees, and the path of the pelvis of each person.

  python3 ground_plan.py --clip DATA_DIR --shots s04,s02 --out FILE.png

This is the "basic structure" that a turning camera allows: one ground plane from body size and foot contact.
It is not a reconstruction of the place. Metres come from the assumed body heights.
"""
import argparse, glob, json
import cv2, numpy as np
from lift3d import I
COL = [(80,200,255),(120,255,120),(255,160,80),(220,120,255),(120,220,220),(200,200,90)]
def main():
    p = argparse.ArgumentParser(); p.add_argument('--clip', required=True); p.add_argument('--shots', required=True); p.add_argument('--out', required=True); a = p.parse_args(); T = []; S = 60
    for s in a.shots.split(','):
        g = json.load(open(f'{a.clip}/ground_{s}.json')); W, H = 520, 620; im = np.full((H, W, 3), 24, np.uint8); P = lambda x, z: (int(W / 2 + x * S), int(H - 60 + z * S))
        for m in range(0, 10): cv2.line(im, P(-4.3, -m), P(4.3, -m), (48, 48, 48), 1); cv2.putText(im, f'{m} m', (4, P(0, -m)[1] - 3), 0, .38, (120, 120, 120), 1)
        c = P(0, 0); w = 320 / g['focal_px']
        for q in (-w, w): cv2.line(im, c, P(q * 9, -9), (110, 110, 110), 1, cv2.LINE_AA)
        cv2.circle(im, c, 6, (255, 255, 255), -1); cv2.putText(im, f"camera, {g['camera_height_m']:.2f} m high", (c[0] + 12, c[1] + 4), 0, .42, (220, 220, 220), 1)
        for i, f in enumerate(sorted(glob.glob(f'{a.clip}/pose3d/{s}_*.npz'))):
            z = np.load(f); x = z['xyz'][:, [I['left_hip'], I['right_hip']]].mean(1); ok = z['supported'][:, :12].mean(1) > .6
            for k in range(1, len(x)):
                if ok[k] and ok[k - 1]: cv2.line(im, P(x[k - 1, 0], x[k - 1, 2]), P(x[k, 0], x[k, 2]), COL[i % 6], 2, cv2.LINE_AA)
            for sd in (0, 1):
                y = z['xyz'][:, I[('left', 'right')[sd] + '_ankle']]; 
                for k in np.where(z['contact'][:, sd] & ok)[0][::4]: cv2.circle(im, P(y[k, 0], y[k, 2]), 1, COL[i % 6], -1)
            cv2.putText(im, f[:-4].split('_')[-1], (P(x[0, 0], 0)[0], P(0, x[0, 2])[1] - 12), 0, .5, COL[i % 6], 1)
        cv2.putText(im, f'{s}: plan of the ground, path of the pelvis, dots = foot contacts', (6, 16), 0, .42, (220, 220, 220), 1); im[:, -1] = 70; T.append(im)
    cv2.imwrite(a.out, np.hstack(T))
if __name__ == '__main__': main()
