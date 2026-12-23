"""The surface of the analytic body (scripts/sdf-body) as a grid of distances, format LGS1, for volume.py and the muscles: python3 scripts/layers/skin-grid.py <lucidleangoose folder with the body> <shapes.json> <head.json> <out.bin>
shapes.json: node scripts/sdf-body/shapes.mjs. The body without a garment, scalp to soles; it is a measure for the inside, not a picture."""
import sys, json, gzip, struct, numpy as np
sys.path.insert(0, sys.argv[1]+'/scripts/sdf-body')
from look import Body
B = Body(json.load(open(sys.argv[2])), sys.argv[3], 0, 0); h, band = 4., 16.; lo = np.array([-192., -32, -320]); n = np.array([14, 53, 20]); g = np.empty(8*n+1, 'f4'); ax = [lo[k]+h*np.arange(8*n[k]+1) for k in range(3)]
for j in range(0, len(ax[1]), 8): q = np.stack(np.meshgrid(ax[0], ax[1][j:j+8], ax[2], indexing='ij'), -1); g[:, j:j+8] = B(q.reshape(-1, 3))[0].reshape(q.shape[:3])
print('nearest place of the box to the surface, mm', [round(float(min(g.take(0, k).min(), g.take(-1, k).min())), 1) for k in range(3)], 'volume l', round((np.clip(.5-g/h, 0, 1).sum())*h**3/1e6, 2))
m = np.zeros(n, '<u2'); kept = []
for c in np.ndindex(*n):
    b = g[tuple(slice(8*a, 8*a+9) for a in c)]
    if b.min() >= band: continue
    if b.max() <= -band: m[c] = 1; continue
    m[c] = len(kept)+2; kept.append(np.round(b.clip(-band, band)/band*127).astype('i1').transpose(2, 1, 0).tobytes())
maps = m.transpose(2, 1, 0).tobytes(); maps += b'\0'*(-len(maps) % 8); blob = maps+b''.join(kept)
head = json.dumps(dict(bodies=[dict(name='suit', matrix=0, lo=list(lo/1000), h=h/1000, band=band/1000, size=[int(v) for v in n], count=len(kept))], arrays=dict(map0=[0, int(m.size), 'Uint16Array'], bricks0=[len(maps), 729*len(kept), 'Int8Array']))).encode(); head += b' '*(-len(head) % 8)
open(sys.argv[4], 'wb').write(gzip.compress(b'LGS1'+struct.pack('<I', len(head))+head+blob, 6)); print('bricks', len(kept))
