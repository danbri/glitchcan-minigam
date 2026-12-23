"""Make the numbers of a grid a true distance to their own surface: at most 1 mm for each mm of way. A ray then never steps through the surface. Used by cage.py; record: docs/people-body/garments.md, "Faults".
The distance functions of the body are up to 1.2 times too long, and the edges of a garment more, because they are joined from parts.
Self-check: python3 scripts/sdf-body/distance.py. Check on blocks of the files of today, without a bake: node scripts/sdf-body/block.mjs suit 170 800 block.f32 && python3 scripts/sdf-body/distance.py block.f32"""
import numpy as np
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

def surface(F, H, fine=1.):
    """Points on the surface F = 0, about `fine` mm apart, with the normals of their triangles, and its corners; mm from the first corner of the grid."""
    v, t, _, _ = marching_cubes(F, 0., spacing=(H,) * 3); n = int(np.ceil(H / fine)); w = np.array([(i, j, n - i - j) for i in range(n + 1) for j in range(n + 1 - i)]) / n
    c = v[t]; N = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); l = np.linalg.norm(N, axis=1); c, N = c[l > 1e-6], N[l > 1e-6] / l[l > 1e-6, None]
    return np.einsum('kc,tcd->tkd', w, c).reshape(-1, 3), np.repeat(N, len(w), 0), v

def way_to(q, points, normals, fine=1.):
    """Distance from q to the surface: from the nearest point of it along the normal there; the way along the triangle to the next point is no distance."""
    d, i = cKDTree(points).query(q, workers=1); up = np.abs(((q - points[i]) * normals[i]).sum(1)); side = np.sqrt(np.maximum(d * d - up * up, 0)); return np.hypot(up, np.maximum(side - .58 * fine, 0))

def true_distance(F, H, band, near=(3., 7.)):
    """F: numbers, mm, less than 0 inside, one for each corner of a grid with the step H. -> the same surface, with a true distance up to `band`.
    Close to the surface: F through its own slope, which is smooth and keeps the surface, but at most 0.15 mm from the way to the surface: beside a kink the slope is wrong. Farther away than near[1]: the way to the surface. Between them a mix."""
    F = np.asarray(F, float); out = np.sign(F) * band
    # The corners near a change of sign, not those with small numbers: near the edge of a garment the numbers jump.
    edge = np.zeros(F.shape, bool)
    for a in range(3): s = np.diff(np.signbit(F), axis=a); lo = [slice(None)] * 3; hi = [slice(None)] * 3; lo[a] = slice(None, -1); hi[a] = slice(1, None); edge[tuple(lo)] |= s; edge[tuple(hi)] |= s
    at = distance_transform_edt(~edge) * H < band + H; q = np.argwhere(at) * H; points, normals, _ = surface(F, H); d = way_to(q, points, normals)
    slope = np.sqrt(sum(np.gradient(np.clip(F, -60, 60), H, axis=a) ** 2 for a in range(3)))[at]; f = F[at]; first = np.clip(np.abs(f) / np.maximum(slope, .3), np.maximum(d - .15, 0), d + .15)
    u = np.clip((d - near[0]) / (near[1] - near[0]), 0, 1); u = u * u * (3 - 2 * u); out[at] = np.sign(f) * np.minimum(first * (1 - u) + d * u, band); return out

def measure(F, H, band, points, normals, count=60000):
    """Steepness and length of the numbers, at places up to 14 mm from the surface."""
    r = np.random.default_rng(5); n = np.array(F.shape); p = points[r.integers(0, len(points), count)] + r.normal(size=(count, 3)) * 6; p = p[((p > 2 * H) & (p < (n - 3) * H)).all(1)]; at = lambda x: map_coordinates(F, (x / H).T, order=1, mode='nearest'); d = way_to(p, points, normals); v = at(p); k = (np.abs(v) < band - 1) & (d < 14) & (d > .5)
    g = np.sqrt(sum((at(p[k] + e) - at(p[k] - e)) ** 2 for e in np.eye(3))) / 2; over = np.abs(v[k]) - d[k]
    return dict(places=int(k.sum()), steep=round(100 * float((g > 1.05).mean()), 1), slope95=round(float(np.percentile(g, 95)), 3), slope99=round(float(np.percentile(g, 99)), 3), long=round(100 * float((over > .5).mean()), 1), longest=round(float(over.max()), 1))

if __name__ == '__main__':
    import sys
    if len(sys.argv) == 1: # self-check: two balls whose numbers are 1.4 times too long outside and jump in one half
        g = np.stack(np.meshgrid(*[4. * np.arange(33)] * 3, indexing='ij'), -1); real = np.minimum(np.linalg.norm(g - [50, 64, 64], axis=-1) - 25.3, np.linalg.norm(g - [85, 64, 64], axis=-1) - 20.7); F = np.where(real > 0, 1.4 * real + 9 * (g[..., 1] > 64) * (real > 6), real); points, normals, _ = surface(F, 4.); a, b = measure(F, 4., 16., points, normals), measure(true_distance(F, 4., 16.), 4., 16., points, normals); print(a, b, sep='\n')
        assert a['steep'] > 40 and a['longest'] > 5, 'the check can fail'; assert b['slope99'] < 1.075 and b['longest'] < 1; print('right') # 1.075: near the surface two corners 4 mm apart may each be .15 mm wrong; 1 mm: a straight line between corners across the ridge of the numbers
        sys.exit()
    for file in sys.argv[1:]:
        head = np.fromfile(file, '<f4', 5); n, H, band = head[:3].astype(int), float(head[3]), float(head[4]); F = np.fromfile(file, '<f4', offset=20).reshape(n[::-1]).transpose(2, 1, 0).astype(float); N = true_distance(F, H, band); points, normals, v = surface(F, H)
        inner = ((v > 2 * H) & (v < (n - 3) * H)).all(1); v = v[inner]; at = lambda G, x: map_coordinates(G, (x / H).T, order=1, mode='nearest'); shift = np.abs(at(N, v)); way = lambda G: np.stack([at(G, v + e) - at(G, v - e) for e in 3 * np.eye(3)], 1); a, b = way(F), way(N); turn = np.degrees(np.arccos(np.clip((a * b).sum(1) / np.maximum(np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1), 1e-9), -1, 1)))
        print(file.split('/')[-1], 'grid', n.tolist()); print('  before', measure(F, H, band, points, normals)); print('  now   ', measure(N, H, band, points, normals)); print('  the surface moves, mm: 95 %% %.3f, 99.9 %% %.3f, most %.2f; its normal turns, degrees: 95 %% %.1f, 99.9 %% %.1f' % (*np.percentile(shift, [95, 99.9]), shift.max(), *np.percentile(turn, [95, 99.9])))
        np.concatenate([head, np.float32(N.transpose(2, 1, 0).ravel())]).astype('<f4').tofile(file.replace('.f32', '-now.f32'))
