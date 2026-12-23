#!/usr/bin/env python3
"""Do two shots show the same place from two camera positions? Homography against fundamental matrix on the
people-free median backgrounds, then relative pose and triangulation where there is parallax.

  python3 twoview.py --work DIR --clip DATA_DIR --focal 1300

Prints one line for each pair and writes DIR/work/twoview.json. A pair with parallax is written with its points.
"""
import argparse, glob, itertools, json, os
import cv2, numpy as np
from cameras import feats, match
def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); p.add_argument('--clip', required=True); p.add_argument('--focal', type=float, required=True); p.add_argument('--pairs'); a = p.parse_args(); out = {}
    ids = [os.path.basename(f)[3:-4] for f in sorted(glob.glob(f'{a.work}/work/bg_s??.png'))]; B = {}
    for s in ids: g = cv2.imread(f'{a.work}/work/bg_{s}.png', 0); B[s] = (g, feats(cv2.createCLAHE(2., (8, 8)).apply(g), 8000), np.load(f'{a.work}/work/cam_{s}.npz')['bg_origin'])
    for s, t in ([q.split('-') for q in a.pairs.split(',')] if a.pairs else itertools.combinations(ids, 2)):
        p0, p1 = match(B[s][1], B[t][1], .8)
        if len(p0) < 20: continue
        p0 = p0 - B[s][2]; p1 = p1 - B[t][2]
        H, h = cv2.findHomography(p0, p1, cv2.RANSAC, 2.); F, f = cv2.findFundamentalMat(p0, p1, cv2.USAC_MAGSAC, 1.5, .9999, 20000)
        if H is None or F is None: continue
        h = h.ravel() > 0; f = f.ravel() > 0; r = dict(matches=len(p0), homography_inliers=int(h.sum()), fundamental_inliers=int(f.sum()))
        # chance level: matches with one side shuffled
        rs = np.random.default_rng(0); ch = []
        for _ in range(3):
            q = rs.permutation(len(p1)); m = cv2.findFundamentalMat(p0, p1[q], cv2.USAC_MAGSAC, 1.5, .9999, 5000)[1]; ch.append(0 if m is None else int(m.sum()))
        r['fundamental_inliers_by_chance'] = max(ch)
        if f.sum() > 25 and f.sum() > 2 * max(ch):
            K = np.array([[a.focal, 0, 320], [0, a.focal, 240], [0, 0, 1]]); E, m = cv2.findEssentialMat(p0[f], p1[f], K, cv2.RANSAC, .9999, 1.5)
            if E is not None and E.shape == (3, 3):
                n, R, tr, mm = cv2.recoverPose(E, p0[f], p1[f], K, mask=m.copy()); mm = mm.ravel() > 0; q0, q1 = p0[f][mm], p1[f][mm]
                if len(q0) > 8:
                    X = cv2.triangulatePoints(K @ np.eye(3, 4), K @ np.c_[R, tr], q0.T.astype(float), q1.T.astype(float)); X = (X[:3] / X[3]).T
                    c = -R.T @ tr.ravel(); v0 = X; v1 = X - c; an = np.degrees(np.arccos(np.clip((v0 * v1).sum(1) / np.linalg.norm(v0, axis=1) / np.linalg.norm(v1, axis=1), -1, 1)))
                    r.update(essential_inliers=int(m.sum()), in_front=int(n), turn_deg=round(float(np.degrees(np.arccos((np.trace(R) - 1) / 2))), 2), triangulation_angle_deg_median=round(float(np.median(an)), 2), depth_10_50_90=[round(float(v), 1) for v in np.percentile(X[:, 2], [10, 50, 90])])
                    np.savez(f'{a.work}/work/tv_{s}_{t}.npz', X=X, p0=q0, p1=q1, R=R, t=tr, h=h[f][mm])
        out[f'{s}-{t}'] = r; print(s, t, r, flush=True)
    json.dump(out, open(f'{a.work}/work/twoview.json', 'w'), indent=1)
if __name__ == '__main__': main()
