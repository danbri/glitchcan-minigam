#!/usr/bin/env python3
"""Focal length from the camera turns (a turning camera needs no depth: H = K R K^-1), and the test for
parallax inside each shot.

  python3 focal.py --work DIR --clip DATA_DIR

For each shot: many point pairs between pictures with different camera angles, robust least squares over one
focal length and one free rotation per picture; the principal point is held at the picture centre.
"""
import argparse, json
import cv2, numpy as np
from scipy.optimize import least_squares
from cameras import feats, match
from common import load
C = np.array([320., 240.])
def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); p.add_argument('--clip', required=True); p.add_argument('--shots', default='s01,s02,s04,s05,s09,s10'); a = p.parse_args(); out = {}
    for sid in a.shots.split(','):
        try: z = np.load(f'{a.work}/work/cam_{sid}.npz'); c = z['centre']
        except Exception: continue
        ok = np.where(z['inliers'] > 60)[0]; x = c[ok, 0]; st = int(z['start'])
        pick = sorted({int(ok[np.abs(x - v).argmin()]) for v in np.linspace(np.percentile(x, 1), np.percentile(x, 99), 7)}); F = {t: load(a.work, st + t, st + t)[0] for t in pick}; ft = {t: feats(F[t], 4000) for t in pick}
        PR = []
        for i in range(len(pick)):
            for j in range(i + 1, len(pick)):
                q0, q1 = match(ft[pick[i]], ft[pick[j]], .7)
                if len(q0) < 30: continue
                h, m = cv2.findHomography(q0, q1, cv2.RANSAC, 1.5); fm, m2 = cv2.findFundamentalMat(q0, q1, cv2.FM_RANSAC, 1.5, .999); m = m.ravel() > 0
                if m.sum() < 25: continue
                PR.append((i, j, q0[m], q1[m], m.mean(), m2.mean() if m2 is not None else 0))
        rng = np.ptp(x)
        def fit(PR, f0=1300.):
            n = len(pick)
            def res(v):
                f = np.exp(v[0]); R = [cv2.Rodrigues(np.r_[0., 0, 0] if k == 0 else v[1 + 3 * (k - 1):4 + 3 * (k - 1)])[0] for k in range(n)]; r = []
                for i, j, q0, q1, *_ in PR:
                    d = np.c_[(q0 - C) / f, np.ones(len(q0))] @ (R[j] @ R[i].T).T; r.append((d[:, :2] / d[:, 2:] * f + C - q1).ravel() / np.sqrt(len(q0) / 50))
                return np.concatenate(r)
            s = least_squares(res, np.r_[np.log(f0), np.zeros(3 * (n - 1))], loss='soft_l1', f_scale=.5); return np.exp(s.x[0]), np.sqrt(np.mean(res(s.x) ** 2))
        if len(PR) < 2: print(sid, 'too few pairs'); continue
        st_ = [fit(PR, v) for v in (700., 1300., 2600.)]; f = min(st_, key=lambda q: q[1])[0]; rs = np.random.default_rng(0); bs = []
        for _ in range(12):
            q = [PR[k] for k in rs.integers(0, len(PR), len(PR))]; bs.append(fit(q, f)[0])
        e = np.concatenate([(lambda d: np.hypot(*(d - r[3]).T))(cv2.perspectiveTransform(r[2][None], cv2.findHomography(r[2], r[3])[0])[0]) for r in PR])
        out[sid] = dict(turn_px=round(float(rng), 1), pairs=len(PR), points=int(sum(len(r[2]) for r in PR)), focal_px=round(float(f)), focal_px_from_starts_700_1300_2600=[round(float(q[0])) for q in st_], rms_px=[round(float(q[1]), 3) for q in st_], focal_px_10_90=[round(float(v)) for v in np.percentile(bs, [10, 90])],
                        homography_residual_px=round(float(np.sqrt(np.mean(e ** 2))), 2), inlier_share_homography=round(float(np.mean([r[4] for r in PR])), 3), inlier_share_fundamental=round(float(np.mean([r[5] for r in PR])), 3))
        print(sid, out[sid], flush=True)
    json.dump(out, open(f'{a.work}/work/focal.json', 'w'), indent=1)
if __name__ == '__main__': main()
