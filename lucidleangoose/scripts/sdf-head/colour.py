"""The colour masks of the face on a cylinder round the head, so that the analytic head needs no texture places: python3 scripts/sdf-head/colour.py <target folder> <picture> <picture of the hair roots> [width]
u = 1/2 + angle / 360 about the axis x = -60 mm (0 at the back, 1/2 at the nose); v = (125 - y) / 292 mm. One unit is 584 mm by 292 mm, as in the pictures of the mesh.
red: tone and green: blood (lips) of skin.jpg; blue: brows of skin.jpg."""
import sys, numpy as np
from PIL import Image
from common import Target
T = Target(sys.argv[1]); w = int(sys.argv[4]) if len(sys.argv) > 4 else 1024; h = w // 2; p = T.pose('rest'); p = np.concatenate([p, p[np.fromfile(T.dir + '/dup.u32', '<u4')]]); uv = np.fromfile(T.dir + '/uv.f32', '<f4').reshape(-1, 2); tri = np.fromfile(T.dir + '/triuv.u32', '<u4').reshape(-1, 3).astype(int)
pic = np.asarray(Image.open('docs/studies/faces/skin.jpg').convert('RGB'), float); H, W = pic.shape[:2]; far = np.full((h, w), -1.); out = np.zeros((h, w, 4)); roots = np.fromfile(T.dir + '/roots.f32', '<f4'); roots = np.concatenate([roots, roots[np.fromfile(T.dir + '/dup.u32', '<u4')]])
r = np.hypot(p[:, 0] + 60, p[:, 2]); U = (.5 + np.arctan2(p[:, 2], p[:, 0] + 60) / (2 * np.pi)) * w; V = (125 - p[:, 1]) / 292 * h
for t in tri[(T.part[np.where(tri < T.n, tri, 0)] == 0).all(1)]:
    x, y = U[t].copy(), V[t]
    if np.ptp(x) > w / 2: x[x < w / 2] += w
    x0, x1, y0, y1 = int(x.min()) - 1, int(x.max()) + 2, max(0, int(y.min()) - 1), min(h, int(y.max()) + 2); A = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
    if abs(A) < 1e-9 or y1 <= y0: continue
    X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); a = ((x[1] - X) * (y[2] - Y) - (x[2] - X) * (y[1] - Y)) / A; b = ((x[2] - X) * (y[0] - Y) - (x[0] - X) * (y[2] - Y)) / A; c = 1 - a - b; m = (a > -.02) & (b > -.02) & (c > -.02)
    if not m.any(): continue
    i, j = Y[m].astype(int), X[m].astype(int) % w; q = np.stack([a[m], b[m], c[m]], 1); R = q @ r[t]; s = R > far[i, j]; i, j, q, R = i[s], j[s], q[s], R[s]; far[i, j] = R; at = q @ uv[t]; gx, gy = np.clip(at[:, 0] * W - .5, 0, W - 1.001), np.clip(at[:, 1] * H - .5, 0, H - 1.001); k, l = gx.astype(int), gy.astype(int); fx, fy = (gx - k)[:, None], (gy - l)[:, None]
    out[i, j, 3] = q @ roots[t]; out[i, j, :3] = (pic[l, k] * (1 - fx) + pic[l, k + 1] * fx) * (1 - fy) + (pic[l + 1, k] * (1 - fx) + pic[l + 1, k + 1] * fx) * fy
from scipy import ndimage
empty = far < 0; near = ndimage.distance_transform_edt(empty, return_distances=False, return_indices=True); out = out[tuple(near)]; Image.fromarray(np.clip(out[..., :3] + .5, 0, 255).astype(np.uint8)).save(sys.argv[2], quality=88)
import os; k = np.zeros((h, w, 3), np.uint8); k[..., 2] = np.clip(127.5 + 127.5 * out[..., 3], 0, 255); Image.fromarray(k).resize((w // 2, h // 2), Image.LANCZOS).save(sys.argv[3], quality=88); print('empty', empty.mean().round(3))
