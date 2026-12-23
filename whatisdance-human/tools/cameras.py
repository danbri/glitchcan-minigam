#!/usr/bin/env python3
"""Camera motion per shot: homography of every picture to one reference picture, a people-free median
background, and the picture-to-picture jitter of the film in the gate.

  python3 cameras.py --work DIR --clip DATA_DIR [--shots s01,s02]

Writes DIR/work/cam_<shot>.npz (H: reference -> picture; ok; inliers) and DIR/work/bg_<shot>.png (film
picture data: never commit it).
"""
import argparse, json
import cv2, numpy as np
from common import load
cv2.setNumThreads(1)

def feats(g, n=2500): return cv2.SIFT_create(n, contrastThreshold=.02).detectAndCompute(g, None)
def match(a, b, r=.75):
    if a[1] is None or b[1] is None or len(b[0]) < 2: return np.zeros((0, 2)), np.zeros((0, 2))
    m = [x for x, y in cv2.BFMatcher().knnMatch(a[1], b[1], k=2) if x.distance < r * y.distance]
    return np.float32([a[0][x.queryIdx].pt for x in m]).reshape(-1, 2), np.float32([b[0][x.trainIdx].pt for x in m]).reshape(-1, 2)

def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); p.add_argument('--clip', required=True); p.add_argument('--shots'); a = p.parse_args()
    for s in json.load(open(f'{a.clip}/shots.json'))['shots']:
        if (s['id'] not in a.shots.split(',')) if a.shots else not s['extract']: continue
        F = load(a.work, s['from'], s['to']); T = len(F); H = np.full((T, 3, 3), np.nan); inl = np.zeros(T, int)
        # key pictures are chained, so a long pan stays connected
        ref = T // 2; keys = {ref: (np.eye(3), feats(F[ref]))}
        for rng in (range(ref, T), range(ref - 1, -1, -1)):
            cur = ref
            for t in rng:
                f = feats(F[t]); best = None
                for kf in sorted(keys, key=lambda q: abs(q - t))[:3]:
                    p0, p1 = match(keys[kf][1], f)
                    if len(p0) < 25: continue
                    h, m = cv2.findHomography(p0, p1, cv2.RANSAC, 1.5)
                    if h is None: continue
                    n = int(m.sum())
                    if n >= 25 and n > .4 * len(p0) and (best is None or n > best[0]): best = (n, h @ keys[kf][0])
                if best is None: continue
                H[t] = best[1] / best[1][2, 2]; inl[t] = best[0]
                if abs(t - cur) >= 25 and best[0] > 60: keys[t] = (H[t], f); cur = t
        # background in the reference frame: median of up to 90 pictures warped back
        g = [t for t in range(T) if inl[t]]; g = [g[i] for i in np.unique(np.linspace(0, len(g) - 1, 90).astype(int))]
        x0, w, h = 260, 1160, 520; O = np.array([[1, 0, x0], [0, 1, 20], [0, 0, 1.]])
        st = np.stack([cv2.warpPerspective(F[t], O @ np.linalg.inv(H[t]), (w, h)) for t in g]).astype(np.float32)
        ma = np.stack([cv2.warpPerspective(np.full(F[t].shape, 255, np.uint8)[:], O @ np.linalg.inv(H[t]), (w, h)) for t in g]) > 250
        st[~ma] = np.nan
        with np.errstate(all='ignore'): bg = np.nanmedian(st, 0)
        cv2.imwrite(f'{a.work}/work/bg_{s["id"]}.png', np.nan_to_num(bg).astype(np.uint8))
        c = np.array([cv2.perspectiveTransform(np.float64([[[320, 240]]]), h)[0, 0] for h in np.nan_to_num(H, nan=1.)])
        np.savez_compressed(f'{a.work}/work/cam_{s["id"]}.npz', H=H, inliers=inl, ref=ref + s['from'], start=s['from'], centre=c, bg_origin=[x0, 20])
        ok = inl > 0; j = np.diff(c[ok], axis=0)
        print(s['id'], 'pictures', T, 'registered', int(ok.sum()), 'median inliers', int(np.median(inl[ok])), 'centre range x %.0f..%.0f y %.0f..%.0f' % (*(c[ok, 0].min(), c[ok, 0].max()), *(c[ok, 1].min(), c[ok, 1].max())),
              'jitter rms px x %.2f y %.2f' % tuple(np.median(np.abs(j), 0) * 1.48), flush=True)
if __name__ == '__main__': main()
