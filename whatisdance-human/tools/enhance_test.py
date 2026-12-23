#!/usr/bin/env python3
"""Does picture repair help the pose model? Same boxes, five versions of the same film pictures.

  python3 enhance_test.py --work DIR --clip DATA_DIR --shot s02 --n 10

Measures the mean score, the agreement of four views (flip x shift) and the share of good body points.
'woven' is the video frame after the clean one, with fields of two film pictures: the cost of no inverse telecine.
"""
import argparse, json
import cv2, numpy as np
from common import load, session, detect, pose, pictures
from track import fuse
def versions(g):
    c = cv2.createCLAHE(3., (8, 8)).apply(g); gm = (255 * (g / 255.) ** 2.2).astype(np.uint8)
    return {'as is': g, 'clahe': c, 'gamma 2.2': gm, 'gamma + clahe': cv2.createCLAHE(2., (8, 8)).apply(gm), 'unsharp': cv2.addWeighted(g, 1.8, cv2.GaussianBlur(g, (0, 0), 2), -.8, 0)}
def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); p.add_argument('--clip', required=True); p.add_argument('--shot', required=True); p.add_argument('--n', type=int, default=10); a = p.parse_args()
    s = [x for x in json.load(open(f'{a.clip}/shots.json'))['shots'] if x['id'] == a.shot][0]; P = pictures(a.work); cap = cv2.VideoCapture(f'{a.work}/src/clip.m4v')
    D = session(f'{a.work}/models/dwpose/yolox_l.onnx'); Q = session(f'{a.work}/models/dwpose/dw-ll_ucoco_384.onnx'); R = {}
    for k in np.linspace(s['from'] + 8, s['to'] - 8, a.n).astype(int):
        g = load(a.work, k, k)[0]; b = detect(D, g); b = b[b[:, 3] - b[:, 1] > 170]
        V = versions(g); f = [cv2.cvtColor((cap.set(1, P[k] + j), cap.read()[1])[1], cv2.COLOR_BGR2GRAY) for j in (-1, 0, 1)]
        comb = [np.abs(q[1:-1].astype(float) - (q[:-2].astype(float) + q[2:]) / 2).mean() for q in f]; V['woven'] = f[int(np.argmax(comb))]
        for n, im in V.items():
            q = np.concatenate([pose(Q, im, b, shift=x) for x in ((-5, -4), (5, 4))], 1)
            for i in range(len(b)):
                xy, sc, sp = fuse(q[i]); h = (b[i, 3] - b[i, 1]); R.setdefault(n, []).append((sc[:17].mean(), np.median(sp[:17]) / h * 100, ((sc[:17] > .3) & (sp[:17] < .02 * h)).mean(), sc[23:].mean()))
    for n, v in R.items(): print(a.shot, '%-14s persons %d  body score %.3f  spread %% of height %.2f  good points %.3f  hand score %.3f' % (n, len(v), *np.mean(v, 0)), flush=True)
if __name__ == '__main__': main()
