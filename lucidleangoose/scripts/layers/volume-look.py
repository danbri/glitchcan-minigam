"""Cut views of the tissue volume in test poses, and what lies outside the skin: python3 scripts/layers/volume-look.py <volume.bin> <folder of volume-check.mjs> <out.png>
Left of each pair: the tissue solver. Right: plain skinning. Bones are stiff and drawn with their own matrices. Record: docs/people-body/body-sdf.md."""
import sys, json, gzip, struct, numpy as np, trimesh
from PIL import Image, ImageDraw, ImageFont
from scipy.spatial import cKDTree
b = gzip.decompress(open(sys.argv[1], 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; head = json.loads(b[8:8+n]); T = dict(Uint8Array='u1', Uint16Array='<u2', Int8Array='i1', Float32Array='<f4')
A = {k: np.frombuffer(b, T[t], c, 8+n+o) for k, (o, c, t) in head['arrays'].items()}; E = A['tet'].reshape(-1, 4).astype(int); F = A['skin'].reshape(-1, 3).astype(int); R = A['node'].reshape(-1, 3); G = np.load(sys.argv[1]+'.npz'); lo, H = G['lo'], float(G['h']); I = json.load(open(sys.argv[2]+'/index.json')); J = np.array(I['rest'])
bone, muscle, skin = G['bone'], G['muscle'], G['skin']; size = np.array(bone.shape); FAT, OTHER, IVORY = (240, 222, 178), (222, 190, 170), (250, 246, 232); red = [(178, 92, 84), (194, 112, 98), (166, 82, 80), (204, 126, 108), (186, 100, 100)]
sinew = np.array(['sinew' in g for g in G['groups']]); trunk = np.array([x.startswith(('chest', 'pelvis', 'v:')) for x in G['names']])
# Outer places of the bones: cells with an empty neighbour. Only bones that the volume should cover.
edge = np.zeros(size, bool)
for ax in range(3):
    for s in (1, -1): edge |= (bone >= 0) & (np.roll(bone, s, ax) != bone)
c = np.argwhere(edge); keep = skin[tuple(c.T)] < -.001; c = c[keep]; bp, bi = lo+H*c, bone[tuple(c.T)]; pick = np.random.default_rng(1).permutation(len(bp))[:10000]; bp, bi = bp[pick], bi[pick]
VIEW = {'arm-to-the-side-150': ('front', lambda M, P: (P(8, 8), [0, 0, 1], [0, 1, 0]), .95, (0, .05)), 'deep-knee-bend': ('leg', None, 1.1, None), 'trunk-bend': ('side', lambda M, P: (P(1, 1)*[1, 1, 0], [1, 0, 0], [0, 1, 0]), 1.0, (.12, .05)), 'trunk-twist': ('across', lambda M, P: (np.array([0, 1.10, 0]), [0, 0, 1], [1, 0, 0]), .6, (0, 0)), 'sitting': ('leg', None, 1.1, None)}
def carry(M, i, p): m = M[i]; return np.einsum('nij,nj->ni', m[:, :, :3], p)+m[:, :, 3]
def winding(T, p):
    """Turns of the surface round each point: 1 inside, 2 where two parts lie in each other, 0 outside."""
    a, b, c = (T[None, :, k]-p[:, None] for k in range(3)); la, lb, lc = (np.linalg.norm(v, axis=2) for v in (a, b, c)); det = np.einsum('ijk,ijk->ij', a, np.cross(b, c)); return np.arctan2(det, la*lb*lc+np.einsum('ijk,ijk->ij', a, b)*lc+np.einsum('ijk,ijk->ij', b, c)*la+np.einsum('ijk,ijk->ij', c, a)*lb).sum(1)/(2*np.pi)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17) if __import__('os').path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else ImageFont.load_default(); W = 560; tiles = []
def cut(X, M, o, u, v, width):
    """Colours of a plane through the body: each tetrahedron gives the rest place of its points."""
    nrm = np.cross(u, v); s = width/W; P = (X-o); q = np.stack([P@u, P@v, P@nrm], 1)[E]; img = np.full((W, W, 3), 238, 'u1'); rest = np.full((W, W, 3), np.nan); hit = (q[:, :, 2].min(1) <= 0) & (q[:, :, 2].max(1) >= 0) & (abs(q[:, :, 0]).min(1) < width/2) & (abs(q[:, :, 1]).min(1) < width/2)
    for t in np.nonzero(hit)[0]:
        p = q[t]; a, b = (p[:, 0].min(), p[:, 0].max()), (p[:, 1].min(), p[:, 1].max()); i = np.arange(max(0, int(np.ceil(a[0]/s+W/2-.5))), min(W, int(a[1]/s+W/2+.5)+1)); j = np.arange(max(0, int(np.ceil(W/2-b[1]/s-.5))), min(W, int(W/2-b[0]/s+.5)+1))
        if not len(i) or not len(j): continue
        D = p[1:]-p[0]
        if abs(np.linalg.det(D)) < 1e-14: continue
        ii, jj = np.meshgrid(i, j); w = np.stack([(ii+.5-W/2)*s-p[0, 0], (W/2-jj-.5)*s-p[0, 1], np.full(ii.shape, -p[0, 2])], -1)@np.linalg.inv(D); ok = (w >= -1e-6).all(-1) & (w.sum(-1) <= 1+1e-6)
        if ok.any(): r = R[E[t]]; rest[jj[ok], ii[ok]] = r[0]+w[ok]@(r[1:]-r[0])
    here = ~np.isnan(rest[..., 0]); g = np.rint((rest[here]-lo)/H).astype(int).clip(0, size-1); m = muscle[tuple(g.T)]; col = np.array([FAT]*len(g), 'u1'); inside = (m >= 0); col[inside] = np.array([IVORY if sinew[k >> 1] else red[(k >> 1) % 5] for k in m[inside]]).reshape(-1, 3)
    img[here] = col; jj, ii = np.mgrid[:W, :W]; world = o+((ii+.5-W/2)*s)[..., None]*np.array(u)+((W/2-jj-.5)*s)[..., None]*np.array(v); B = np.zeros((W, W), bool)
    for k, i in enumerate(I['index']):
        m = M[i]; p = (world-m[:, 3])@np.linalg.inv(m[:, :3]).T; ix = np.rint((p-lo)/H).astype(int); ok = ((ix >= 0) & (ix < size)).all(-1); z = np.zeros((W, W), bool); z[ok] = bone[tuple(ix[ok].T)] == k; B |= z
    img[B & here] = IVORY; img[B & ~here] = (214, 60, 40); line = here & ~(np.roll(here, 1, 0) & np.roll(here, -1, 0) & np.roll(here, 1, 1) & np.roll(here, -1, 1)); img[line] = (150, 104, 80); return Image.fromarray(img)
for name, (kind, frame, width, off) in VIEW.items():
    raw = np.fromfile(f'{sys.argv[2]}/{name}.f32', '<f4'); N = I['nodes']; X, B = raw[:3*N].reshape(-1, 3), raw[3*N:6*N].reshape(-1, 3); M = raw[6*N:].reshape(-1, 3, 4); P = lambda b, j: M[b][:, :3]@J[j]+M[b][:, 3]
    if kind == 'leg': a, k, e = P(10, 10), P(11, 11), P(12, 12); nrm = np.cross(k-a, e-k); nrm /= np.linalg.norm(nrm); nrm *= np.sign(nrm[2]); u = np.cross([0, 1, 0], nrm); u /= np.linalg.norm(u); v = np.cross(nrm, u); o = (a+k+e)/3+.12*v
    else: o, u, v = frame(M, P); u, v = np.array(u, float), np.array(v, float); o = o+off[0]*u+off[1]*v
    row = [f'{name:22s}']; q = carry(M, np.array(I['index'])[bi], bp)
    at0 = o
    for title, Y in (('solver', X), ('skinning', B)):
        m = trimesh.Trimesh(Y, F, process=False); wind = np.concatenate([winding(Y[F], p) for p in np.array_split(q, 40)]); d = np.zeros(len(q)); o = np.nonzero(wind < .5)[0]; d[o] = -trimesh.proximity.closest_point(m, q[o])[1] if len(o) else 0; out = d < -.0005; row.append(f'{title}: bone outside the skin {100*out.mean():.2f} %, most {max(0, -1000*d.min()):.1f} mm, volume {1000*m.volume:.2f} l |'); worst = {}
        for k in bi[out]: worst[G['names'][k]] = worst.get(G['names'][k], 0)+1
        row.append(str(dict(sorted(worst.items(), key=lambda z: -z[1])[:4]))); im = cut(Y, M, at0, u, v, width); ImageDraw.Draw(im).text((10, 8), name.replace('-', ' ')+(', tissue solver' if title == 'solver' else ', plain skinning'), fill=(40, 40, 40), font=font); tiles.append(im)
    print(*row, flush=True)
sheet = Image.new('RGB', (4*W+18, 3*W+12), 'white')
for k, im in enumerate(tiles): sheet.paste(im, ((k % 4)*(W+6), (k//4)*(W+6)))
sheet.save(sys.argv[3])
