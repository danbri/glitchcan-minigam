"""Sample the signed distance of the open hand and forearm. No input triangles.
Run python scripts/sdf-body/hand-surface.py <output.bin> from lucidleangoose.
The second side uses reflected rest geometry and its own live links.
"""
import gzip
import json
from pathlib import Path
import struct
import subprocess
import sys

import numpy as np
import pymeshlab as ml
from scipy.ndimage import label
from skimage.measure import marching_cubes
import trimesh
from look import Body


def field():
    root = Path(__file__).resolve().parents[2]
    code = """
      import { shapesIn } from './scripts/sdf-body/shapes.mjs'
      import { ANA_BODY } from './src/engine/characters/skin-shapes.js'
      console.log(JSON.stringify([shapesIn({hand:'straight'}), ANA_BODY.joints]))
    """
    data, joints = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', code], cwd=root))
    # Isolate this limb before sampling. Skin contact with a thigh cannot
    # join the two surfaces, even in a tightly fitting rest pose.
    data['trunk'] = []
    data['limbs'] = [next(q for q in data['limbs'] if q['n'] == 'arm')]
    return Body(data, None, 0), np.array(joints['wrist']), joints['elbow'][1]


def check_digits(body, wrist):
    # A slice between the web and the PIP joints must see four distinct fingers.
    for y in [-110, -115, -120, -125]:
        q = np.stack(np.meshgrid(np.arange(-49, 37, .5), [y], np.arange(-25, 25, .5),
                                 indexing='ij'), -1)
        for side in [1, -1]:
            values = body(((q + wrist) * [1, 1, side]).reshape(-1, 3))[0]
            n = label(values.reshape(q.shape[0], -1) < 0)[1]
            if n != 4:
                raise ValueError(f'{n} finger sections at {y} mm, side {side}')


def extract(body, wrist, elbow):
    # Keep the upper edge inside the sleeve. The line is open at the top.
    axes = [np.arange(-66, 91), np.arange(-205, elbow - wrist[1] + 90), np.arange(-91, 61)]
    d = np.full(tuple(map(len, axes)), 20, dtype=np.float32)
    for j in range(0, len(axes[1]), 12):
        q = np.stack(np.meshgrid(axes[0], axes[1][j:j+12], axes[2], indexing='ij'), -1)
        d[:, j:j+12] = body(q.reshape(-1, 3) + wrist)[0].reshape(q.shape[:-1])
    if min(d[0].min(), d[-1].min(), d[:, 0].min(), d[:, :, 0].min(), d[:, :, -1].min()) <= 0:
        raise ValueError('Arm field clipped')
    p, t, _, _ = marching_cubes(d, 0, allow_degenerate=False)
    p += np.array([v[0] for v in axes])
    ms = ml.MeshSet()
    ms.add_mesh(ml.Mesh(p, t))
    ms.meshing_decimation_quadric_edge_collapse(targetfacenum=15000, preservetopology=True,
                                                 preservenormal=True, preserveboundary=True)
    mesh = trimesh.Trimesh(ms.current_mesh().vertex_matrix(), ms.current_mesh().face_matrix())
    if mesh.body_count > 1:
        pieces = sorted(mesh.split(only_watertight=False, repair=False), key=lambda m: -m.area)
        for piece in pieces[1:]:
            print('isolated surface, mm', piece.bounds, 'area', piece.area)
            if piece.area > 30:
                raise ValueError('Detached surface')
        mesh = pieces[0]
    if mesh.body_count != 1 or mesh.euler_number != 1:
        raise ValueError(f'Expected one arm with only the sleeve end open, got {mesh.body_count}, Euler {mesh.euler_number}')
    mesh.fix_normals()
    p = np.asarray(mesh.vertices)
    # Outward normals from the signed field, independently of triangle winding.
    grad = np.stack([body(p+wrist+e)[0] - body(p+wrist-e)[0] for e in np.eye(3)*.5], 1)
    n = grad / np.linalg.norm(grad, axis=1, keepdims=True)
    if not np.isfinite(n).all():
        raise ValueError('Invalid surface normals')
    if np.mean((n * mesh.vertex_normals).sum(1)) < 0:
        mesh.invert()
    err = np.abs(body(p + wrist)[0])
    print(len(p), 'vertices, error in mm (median, p95, max)', np.percentile(err, [50, 95, 100]))
    if len(p) > 65535 or err.max() > 2:
        raise ValueError('Failed surface tolerance')
    return p, n, mesh.faces


def save(path, p, n, triangles):
    arrays, data = {}, bytearray()
    for key, a, dtype, kind in [('position', p, '<f4', 'Float32Array'),
                                 ('normal', n, '<f4', 'Float32Array'),
                                 ('triangle', triangles, '<u2', 'Uint16Array')]:
        arrays[key] = [len(data), a.size, kind]
        data.extend(a.astype(dtype).tobytes())
    header = json.dumps(dict(bodies=[], arrays=arrays)).encode()
    header += b' ' * (-len(header) % 8)
    path.write_bytes(gzip.compress(b'LGS1' + struct.pack('<I', len(header)) + header + data, mtime=0))


if __name__ == '__main__':
    surface, origin, top = field()
    check_digits(surface, origin)
    if sys.argv[1] != '--check':
        save(Path(sys.argv[1]), *extract(surface, origin, top))
