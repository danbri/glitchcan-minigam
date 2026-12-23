#!/usr/bin/env python3
"""A small skeleton-only animation (GIF, plain background, no film picture): left the 2D points as the camera saw
them, right the 3D estimate from a slowly turning view.

  python3 anim.py --clip DATA_DIR --shot s04 --from 640 --to 770 --out FILE.gif [--folder pose3d]

Needs pillow. One GIF frame for each film picture, 60 ms (the film: 62.6 ms).
"""
import argparse, glob
import numpy as np
from PIL import Image, ImageDraw
from lift3d import J
B2 = [(5,7),(7,9),(6,8),(8,10),(5,6),(11,12),(5,11),(6,12),(11,13),(13,15),(12,14),(14,16),(0,1),(0,2),(1,3),(2,4),(15,19),(15,17),(16,22),(16,20)]
E3 = [(0,2),(2,4),(1,3),(3,5),(0,1),(6,7),(0,6),(1,7),(6,8),(8,10),(7,9),(9,11),(10,15),(11,16),(12,13),(12,14)]
COL = [(255,200,80),(120,255,120),(90,160,255),(255,120,220),(220,220,120),(120,220,220)]
def main():
    p = argparse.ArgumentParser()
    for q in ('--clip', '--shot', '--out'): p.add_argument(q, required=True)
    p.add_argument('--from', dest='f', type=int, required=True); p.add_argument('--to', dest='t', type=int, required=True); p.add_argument('--folder', default='pose3d'); p.add_argument('--height', type=int, default=270); a = p.parse_args()
    ld = lambda d: {f[:-4].split('_')[-1]: {k: v for k, v in np.load(f).items()} for f in sorted(glob.glob(f'{a.clip}/{d}/{a.shot}_*.npz'))}
    P2, P3 = ld('pose2d'), ld(a.folder); W, H = int(a.height * 4 / 3), a.height; s2 = H / 480; al = []
    for z in P3.values(): k = (z['picture'] >= a.f) & (z['picture'] <= a.t); al.append(z['xyz'][k].reshape(-1, 3))
    al = np.concatenate(al); c = (np.percentile(al, 3, 0) + np.percentile(al, 97, 0)) / 2; r = np.percentile(np.hypot(*(al - c)[:, [0, 2]].T), 97); S = min(W / 2 / (r + .3), H / 2.6); fr = []
    for k in range(a.f, a.t + 1):
        im = Image.new('RGB', (2 * W, H), (22, 24, 28)); d = ImageDraw.Draw(im); th = np.radians(55 * np.sin((k - a.f) / max(a.t - a.f, 1) * 2 * np.pi)); ti = np.radians(12)
        for i, (n, z) in enumerate(P2.items()):
            q = k - z['picture'][0]
            if not 0 <= q < len(z['picture']): continue
            x, l = z['clean_xy'][q] * s2, z['level'][q]
            for u, v in B2:
                if l[u] and l[v]: m = max(l[u], l[v]); d.line([*x[u], *x[v]], fill=COL[i % 6] if m < 3 else (110, 110, 110), width=3 if m == 1 else 1)
            for j in range(23, 65):
                if l[j] == 1: d.point(tuple(x[j]), fill=COL[i % 6])
        def pr(X):
            X = X - np.array([c[0], 0, c[2]]); x = np.cos(th) * X[..., 0] + np.sin(th) * X[..., 2]; z = -np.sin(th) * X[..., 0] + np.cos(th) * X[..., 2]
            return np.stack([1.5 * W + x * S, H * .86 - (X[..., 1] * np.cos(ti) - z * np.sin(ti)) * S], -1)
        for g in np.arange(-3, 3.1, 1):
            for A, B_ in (((g, -3), (g, 3)), ((-3, g), (3, g))):
                q = pr(np.array([[c[0] + A[0], 0, c[2] + A[1]], [c[0] + B_[0], 0, c[2] + B_[1]]])); d.line([*q[0], *q[1]], fill=(48, 52, 60))
        for i, n in enumerate(P2):
            if n not in P3: continue
            z = P3[n]; q = k - z['picture'][0]
            if not 0 <= q < len(z['picture']): continue
            x = pr(z['xyz'][q].astype(float)); l = z['level'][q]
            for u, v in E3: m = max(l[u], l[v]); d.line([*x[u], *x[v]], fill=COL[i % 6] if m < 3 else (110, 110, 110), width=3 if m <= 1 else 2)
        d.rectangle([0, 0, W - 1, H - 1], outline=(60, 60, 60)); d.text((5, 4), f'{a.shot} picture {k}  2D', fill=(200, 200, 200)); d.text((W + 5, 4), '3D estimate, turning view', fill=(200, 200, 200)); fr.append(im.quantize(24, dither=0))
    fr[0].save(a.out, save_all=True, append_images=fr[1:], duration=60, loop=0, optimize=True)
if __name__ == '__main__': main()
