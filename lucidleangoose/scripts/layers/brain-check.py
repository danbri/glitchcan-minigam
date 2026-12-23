"""Does the brain lie inside the skull? Measured on the two files that the app loads, at full detail, apart from the tool that made the brain: python3 scripts/layers/brain-check.py [organs.bin] [head-bones.bin]"""
import gzip, json, struct, sys, numpy as np
from scipy.ndimage import distance_transform_edt as edt, label
A = sys.argv[1:]+['public/characters/ana-organs.bin', 'public/characters/ana-head-bones.bin'][len(sys.argv)-1:]
def load(path):
    b = open(path, 'rb').read(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b; n = struct.unpack('<I', b[4:8])[0]; head = json.loads(b[8:8+n]); T = dict(Uint8Array='u1', Uint16Array='<u2', Uint32Array='<u4', Int8Array='i1', Int16Array='<i2', Float32Array='<f4'); return head, {k: np.frombuffer(b, T[t], c, 8+n+o) for k, (o, c, t) in head['arrays'].items()}
h, a = load(A[1]); b = h['bodies'][0]; s = np.array(b['size']); m = a['map0'].reshape(s[::-1]).transpose(2, 1, 0); br = a['bricks0'].reshape(-1, 9, 9, 9).transpose(0, 3, 2, 1); g = np.full(8*s+1, b['band'], 'f4')
for c in np.argwhere(m != 0): i = m[tuple(c)]; g[tuple(slice(8*v, 8*v+9) for v in c)] = -b['band'] if i == 1 else br[i-2]/127*b['band']
o, q = load(A[0]); part = next(v for v in o['muscles']['groups'] if v['name'] == 'brain'); band = o['muscles']['band']; cell = q['cell'].reshape(-1, 8); corner = q['corner'].reshape(-1, 3); pts = []
u = np.stack([np.arange(729) % 9, np.arange(729)//9 % 9, np.arange(729)//81], 1)/8
for k in range(part['first'], part['first']+part['count']): v = q['bricks'][729*k:729*k+729]; r0, r7 = corner[cell[k, 0]], corner[cell[k, 7]]; keep = (v <= 0) & (abs(v.astype(float))*band/127 < .001); pts.append(r0+(r7-r0)*u[keep])
P = np.concatenate(pts); ix = np.rint((P-b['lo'])/b['h']).astype(int); inside = ((ix >= 0) & (ix < g.shape)).all(1); print('points on the surface of the brain', len(P), '; beyond the field of the skull', int((~inside).sum()), '; step of the skull mm', 1000*b['h']); ix = tuple(ix[inside].T); P = P[inside]
bone = g <= 0; depth = edt(bone)*b['h']; print('skull called', b['name'])
# the room of the skull: free places whose only bone above is the roof, the largest piece of them
up = bone[:, ::-1]; starts = np.zeros(up.shape, 'i4'); starts[:, 1:] = up[:, 1:] & ~up[:, :-1]; starts[:, 0] = up[:, 0]; roof = np.cumsum(starts, 1)[:, ::-1]; L, n = label(~bone & (roof == 1)); size = np.bincount(L.ravel()); size[0] = 0; room = L == size.argmax(); away = edt(~room)*b['h']; print('room of the skull ml', round(room.sum()*b['h']**3*1e6))
high = P[:, 1] > P[:, 1].max()-.105 # above the hole for the stem
for name, w in (('all', high | True), ('without the stem', high)):
    d, e = 1000*depth[ix][w], 1000*away[ix][w]; k = e.argmax(); print(f'{name}: in bone {(d > 0).mean()*100:.2f} %, deepest {d.max():.2f} mm; outside the room {(e > 0).mean()*100:.2f} %, more than 1 mm {(e > 1).mean()*100:.2f} %, farthest {e.max():.2f} mm at {np.round(1000*P[w][k]).astype(int)}; nearest bone to the brain {1000*(edt(~bone)*b["h"])[ix][w].min():.2f} mm')
print('box of the brain mm', np.round(1000*P.min(0)).astype(int), np.round(1000*P.max(0)).astype(int))
