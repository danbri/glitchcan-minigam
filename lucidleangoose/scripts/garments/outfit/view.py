"""Small pictures of the garments alone, for the work on them: picture([(x, T, colour), ...], out.png, yaws). No body."""
import numpy as np, zlib, struct
from numba import njit
@njit(cache=True, fastmath=True)
def fill(P, N, C, T, W, H, z, img, both):
    for t in range(len(T)):
        a, b, c = P[T[t, 0]], P[T[t, 1]], P[T[t, 2]]; det = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
        if abs(det) < 1e-9: continue
        x0 = max(0, int(min(a[0], b[0], c[0]))); x1 = min(W-1, int(max(a[0], b[0], c[0])) + 1); y0 = max(0, int(min(a[1], b[1], c[1]))); y1 = min(H-1, int(max(a[1], b[1], c[1])) + 1)
        for y in range(y0, y1+1):
            for x in range(x0, x1+1):
                u = ((x-a[0])*(c[1]-a[1]) - (y-a[1])*(c[0]-a[0]))/det; v = ((b[0]-a[0])*(y-a[1]) - (b[1]-a[1])*(x-a[0]))/det
                if u < 0 or v < 0 or u+v > 1: continue
                d = a[2]*(1-u-v) + b[2]*u + c[2]*v
                if d <= z[y, x]: continue
                z[y, x] = d; n0 = N[T[t, 0]]*(1-u-v) + N[T[t, 1]]*u + N[T[t, 2]]*v; l = (n0**2).sum()**.5 + 1e-9; n0 = n0/l; back = n0[2] < 0
                if back: n0 = -n0
                s = .22 + .62*max(0., n0[0]*.45 + n0[1]*.62 + n0[2]*.64) + .25*max(0., -n0[0]*.8 + n0[1]*.1 + n0[2]*.55)
                for k in range(3): img[y, x, k] = C[T[t, 0], k]*(1-u-v)*s + C[T[t, 1], k]*u*s + C[T[t, 2], k]*v*s
                if back and both == 0: img[y, x, 0] = .5*s; img[y, x, 1] *= .6; img[y, x, 2] *= .6
def normals(x, T):
    f = np.cross(x[T[:, 1]] - x[T[:, 0]], x[T[:, 2]] - x[T[:, 0]]); n = np.zeros_like(x)
    for k in range(3): np.add.at(n, T[:, k], f)
    return n/np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
def png(path, img):
    a = np.clip(img*255, 0, 255).astype(np.uint8); h, w, _ = a.shape; raw = b''.join(b'\0' + a[y].tobytes() for y in range(h)); c = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + c(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + c(b'IDAT', zlib.compress(raw, 6)) + c(b'IEND', b''))
def picture(parts, out, yaws=(0, 90, 180), centre=(0, 1130, 0), half=370, size=760, both=1, wide=.95, pitch=0.):
    rows = []; W = int(size*wide); 
    for yaw in yaws:
        a = np.radians(yaw); fw = np.array([np.cos(a)*np.cos(np.radians(pitch)), np.sin(np.radians(pitch)), np.sin(a)*np.cos(np.radians(pitch))]); rt = np.array([np.sin(a), 0, -np.cos(a)]); up = np.cross(fw, rt); R = np.stack([rt, up, fw]); S = 2; z = np.full((size*S, W*S), -1e9); img = np.full((size*S, W*S, 3), .93)
        for x, T, col in parts:
            q = (x - np.array(centre)) @ R.T; k = size*S/2/half; P = np.c_[W*S/2 + q[:, 0]*k, size*S/2 - q[:, 1]*k, q[:, 2]]; C = np.broadcast_to(np.array(col, float), (len(x), 3)).copy(); fill(P, normals(x, T) @ R.T, C, T.astype(np.int64), W*S, size*S, z, img, both)
        rows.append(img.reshape(size, S, W, S, 3).mean((1, 3)))
    png(out, np.concatenate(rows, 1)**(1/1.6))
