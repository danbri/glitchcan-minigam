"""Shared parts of the analytic head tools: the target mesh in mm round the middle of the eyes, a small rasteriser, a clay shade and picture strips."""
import json, os, numpy as np
VIEWS = {'front': (0, 0), 'three-quarter': (-38, 0), 'side': (-90, 0), 'other': (38, 0), 'below': (-25, -32), 'above': (-25, 32)}

class Target:
    def __init__(self, folder):
        self.dir = folder; j = self.info = json.load(open(folder + '/target.json')); rd = lambda f, t: np.fromfile(folder + '/' + f, t)
        self.n = j['n']; e = np.array([x['at'] for x in j['eyes']]); self.origin = np.array([e[:, 0].mean(), e[:, 1].mean(), e[:, 2].mean()])
        self.eyes = [((np.array(x['at']) - self.origin) * 1000, x['r'] * 1000) for x in j['eyes']]
        self.tri = rd('tri.u32', '<u4').reshape(-1, 3).astype(np.int64); self.part = rd('part.u8', 'u1'); self.jaw = rd('jaw.f32', '<f4'); self.hold = rd('hold.u8', 'u1'); self.mirror = rd('mirror.u32', '<u4').astype(np.int64)
        self.hinge = (np.array(j['condyle']) - self.origin) * 1000
    def pose(self, k): return (np.fromfile(self.dir + '/' + self.info['poses'][k]['file'], '<f4').reshape(-1, 3).astype(float) - self.origin) * 1000

def normals(p, tri):
    c = np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]); n = np.zeros_like(p)
    for k in range(3): np.add.at(n, tri[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

def camera(view, far=900., half=150., aim=(-55., -25., 0.)):
    """yaw 0 looks at the face from the front; the person's x axis points forward, z to the person's right."""
    yaw, pitch = [np.radians(v) for v in (VIEWS[view] if isinstance(view, str) else view)]
    to = np.array([np.cos(pitch) * np.cos(yaw), np.sin(pitch), np.cos(pitch) * np.sin(yaw)]); aim = np.array(aim, float)
    fw = -to; rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    return dict(eye=aim + far * to, fw=fw, rt=rt, up=up, f=half / far, far=far)

def raster(p, nor, tri, cam, w, h, attr=None):
    q = p - cam['eye']; z = q @ cam['fw']; k = h / 2 / cam['f'] / z; x = w / 2 + (q @ cam['rt']) * k; y = h / 2 - (q @ cam['up']) * k
    depth = np.full((h, w), np.inf); N = np.zeros((h, w, 3)); A = None if attr is None else np.zeros((h, w, attr.shape[1])); iz = 1 / z
    X, Y = x[tri], y[tri]; lo = np.floor(np.stack([X.min(1), Y.min(1)], 1)).astype(int); hi = np.ceil(np.stack([X.max(1), Y.max(1)], 1)).astype(int)
    area = (X[:, 1] - X[:, 0]) * (Y[:, 2] - Y[:, 0]) - (X[:, 2] - X[:, 0]) * (Y[:, 1] - Y[:, 0])
    for t in np.nonzero((np.abs(area) > 1e-9) & (hi[:, 0] >= 0) & (hi[:, 1] >= 0) & (lo[:, 0] < w) & (lo[:, 1] < h))[0]:
        x0, y0, x1, y1 = max(lo[t, 0], 0), max(lo[t, 1], 0), min(hi[t, 0] + 1, w), min(hi[t, 1] + 1, h); gx, gy = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
        a = ((X[t, 1] - gx) * (Y[t, 2] - gy) - (X[t, 2] - gx) * (Y[t, 1] - gy)) / area[t]; b = ((X[t, 2] - gx) * (Y[t, 0] - gy) - (X[t, 0] - gx) * (Y[t, 2] - gy)) / area[t]; c = 1 - a - b
        i = tri[t]; d = 1 / np.where((s := a * iz[i[0]] + b * iz[i[1]] + c * iz[i[2]]) > 0, s, 1e-9); m = (a >= -1e-6) & (b >= -1e-6) & (c >= -1e-6) & (d < depth[y0:y1, x0:x1])
        if m.any():
            depth[y0:y1, x0:x1][m] = d[m]; wt = np.stack([a[m], b[m], c[m]], 1); N[y0:y1, x0:x1][m] = wt @ nor[i]
            if A is not None: A[y0:y1, x0:x1][m] = wt @ attr[i]
    N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9); return depth, N, A

def rays(cam, w, h):
    gx, gy = np.meshgrid(np.arange(w) + .5, np.arange(h) + .5); k = cam['f'] * 2 / h
    d = cam['fw'] + ((gx - w / 2) * k)[..., None] * cam['rt'] + ((h / 2 - gy) * k)[..., None] * cam['up']; L = np.linalg.norm(d, axis=2, keepdims=True); return d / L, 1 / L[..., 0]

def clay(depth, N, cam, albedo=(.62, .45, .37)):
    """The same plain shade for mesh and field: a key light with the camera, a weak fill, a rim of sky. Not the skin of the app."""
    hit = np.isfinite(depth); l = cam['fw'] * -.62 + cam['rt'] * -.55 + cam['up'] * .56; l /= np.linalg.norm(l); m = cam['rt'] * .9 - cam['fw'] * .4; m /= np.linalg.norm(m)
    A = np.broadcast_to(np.asarray(albedo, float), N.shape); s = np.clip(N @ l, 0, 1); f = np.clip(N @ m, 0, 1); sky = .5 + .5 * N[..., 1]; h = l - cam['fw']; h /= np.linalg.norm(h); g = np.clip(N @ h, 0, 1) ** 40
    c = A * (1.0 * s + .16 * f + .26 * sky + .06)[..., None] + .10 * g[..., None]; c = np.clip(c, 0, 1) ** (1 / 2.2); c[~hit] = (.20, .24, .25); return c

def eyes_over(depth, N, cam, eyes, scale=1.0, look=.0):
    """Two plain eyeballs with an iris, so that a clay head can be judged."""
    h, w = depth.shape; d, _ = rays(cam, w, h); A = np.zeros((h, w, 3)); on = np.zeros((h, w), bool); depth = depth.copy(); N = N.copy()
    for at, r in eyes:
        r = r * scale; o = cam['eye'] - at; b = d @ o; q = b * b - (o @ o - r * r); ok = q > 0; t = -b - np.sqrt(np.where(ok, q, 0)); z = t * (d @ cam['fw']); m = ok & (z < depth); P = (o + t[..., None] * d) / r
        depth[m] = z[m]; N[m] = P[m]; on |= m; a = np.arccos(np.clip(P[..., 0], -1, 1)); c = np.where((a < .15)[..., None], (.02, .02, .02), np.where((a < .39)[..., None], (.16, .21, .12), (.75, .70, .66))); A[m] = c[m]
    return depth, N, on, A

def save(path, rows, quality=90):
    from PIL import Image
    im = np.concatenate([np.concatenate(r, 1) for r in rows], 0) if isinstance(rows[0], (list, tuple)) else rows[0]
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(path, quality=quality)
