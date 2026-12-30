"""Build both hand subdomains from Ana's SDF caches. Run from lucidleangoose.
The two wrist caps are already triangulated by volume.py. Preserve their
vertices and triangles exactly. The shared arm cache is in straight wrist mm.
"""
from pathlib import Path
import gzip
import json
import struct
import subprocess
import sys

import numpy as np
import tetgen
import trimesh


def read(name):
    data = gzip.decompress(Path(f'public/characters/ana-{name}.bin').read_bytes())
    start = 8 + int.from_bytes(data[4:8], 'little')
    arrays = json.loads(data[8:start])['arrays']
    types = dict(Uint16Array='<u2', Uint32Array='<u4', Float32Array='<f4',
                 Uint8Array='u1', Int8Array='i1')
    return {k: np.frombuffer(data, types[t], n, start + o) for k, (o, n, t) in arrays.items()}


def boundary(tri):
    edges = np.vstack((tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]))
    _, ids, count = np.unique(np.sort(edges, 1), axis=0, return_inverse=True, return_counts=True)
    ring = dict(edges[count[ids.ravel()] == 1].tolist())
    assert len(ring) == (count == 1).sum()
    order = [next(iter(ring))]
    while len(order) < len(ring):
        order.append(ring[order[-1]])
    assert ring[order[-1]] == order[0] and len(set(order)) == len(order)
    return np.array(order)


def bridge(v, a, b):
    """Walk equally oriented open rims. Advance along the shorter diagonal."""
    i, j = np.unravel_index(np.argmin(np.linalg.norm(v[a, None] - v[b], axis=-1)), (len(a), len(b)))
    a, b = np.roll(a, -i), np.roll(b, -j)
    a, b = np.r_[a, a[0]], np.r_[b, b[0]]
    faces = []
    i = j = 0
    while i < len(a)-1 or j < len(b)-1:
        if j == len(b)-1 or (i < len(a)-1 and
                             np.linalg.norm(v[a[i+1]]-v[b[j]]) < np.linalg.norm(v[b[j+1]]-v[a[i]])):
            faces.append([a[i+1], a[i], b[j]])
            i += 1
        else:
            faces.append([a[i], b[j], b[j+1]])
            j += 1
    return np.array(faces)


def build(side, wrist, cut, arms, trunk):
    v = arms['position'].reshape(-1, 3)
    t = arms['triangle'].reshape(-1, 3)
    # End the fine surface 12 mm short of the cut for the transition fan.
    sel, t = np.unique(t[(v[t, 1] < cut['wrist']*1000-wrist[1]-12).all(1)], return_inverse=True)
    t = t.reshape(-1, 3)
    v = (v[sel]+wrist)*[1, 1, side]
    if side < 0:
        t = t[:, ::-1]
    p = trunk['node'].reshape(-1, 3)*1000
    f = trunk['skin'].reshape(-1, 3)
    q = p[f]
    caps = np.flatnonzero((q[:, :, 2]*side > cut['hand']*1000+20).all(1) &
                          (q[:, :, 1] < cut['wrist']*1000+12).all(1))
    ids, c = np.unique(f[caps], return_inverse=True)
    c = c.reshape(-1, 3)+len(v)
    v = np.vstack([v, p[ids]])
    if trimesh.Trimesh(v, c, process=False).face_normals[:, 1].mean() < 0:
        c = c[:, ::-1]
    skin = np.vstack([t, bridge(v, boundary(t), boundary(c)[::-1])])
    shell = np.vstack([skin, c])
    mesh = trimesh.Trimesh(v, shell, process=False)
    assert mesh.is_volume and mesh.euler_number == 2
    # No Steiner points on the surface. Every exterior vertex has a live owner.
    x, tet, *_ = tetgen.TetGen(v, shell).tetrahedralize(switches='pYq1.6Q')
    assert np.array_equal(x[:len(v)], v)
    edges = x[tet[:, 1:]]-x[tet[:, 0:1]]
    det = np.linalg.det(edges)
    assert det.min() > 0 and np.isclose(det.sum()/6, mesh.volume)
    print(side, len(tet), 'tets, volume ml', det.sum()/6000,
          'edge mm', np.percentile(np.linalg.norm(edges, axis=-1), [5, 50, 95]))
    return dict(node=x, tet=tet, skin=skin, arm=sel, wrist=ids, cap=caps)


if __name__ == '__main__':
    code = """import { ANA_BODY } from './src/engine/characters/skin-shapes.js'
console.log(JSON.stringify(ANA_BODY.joints.wrist))"""
    wrist = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code]))
    cut = json.loads(Path('scripts/layers/ana-job.json').read_text())['cut']
    arms, trunk = read('arms'), read('tissue')
    data = bytearray()
    header = dict(bodies=[], arrays={}, armCount=arms['position'].size//3)
    for n, side in enumerate([1, -1]):
        for key, values in build(side, wrist, cut, arms, trunk).items():
            data.extend(b'\0' * (-len(data) % 4))
            if key != 'node':
                assert values.min() >= 0 and values.max() < 65536
            kind, dtype = ('Float32Array', '<f4') if key == 'node' else ('Uint16Array', '<u2')
            header['arrays'][key+str(n)] = [len(data), values.size, kind]
            data.extend(values.astype(dtype).tobytes())
    raw = json.dumps(header).encode()
    raw += b' ' * (-len(raw) % 8)
    Path(sys.argv[1]).write_bytes(gzip.compress(b'LGS1'+struct.pack('<I', len(raw))+raw+data, mtime=0))
