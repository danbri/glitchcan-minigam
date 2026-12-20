"""Pack Pebegou's CC BY 4.0 lioness for the WebGPU study. See lion.md.

python3 scripts/build-lion.py path/to/84d56e6cfcf247cb8fe468312f371677.glb
Needs NumPy. This reader is specific to the packed accessors in this asset.
"""
from pathlib import Path
import json
import struct
import sys

import numpy as np

data = Path(sys.argv[1]).read_bytes()
size = struct.unpack_from('<I', data, 12)[0]
gl = json.loads(data[20:20+size])
assert gl['asset']['extras']['source'].endswith('84d56e6cfcf247cb8fe468312f371677')
out = Path(__file__).resolve().parents[1] / 'docs/studies/picture-house/lion.bin'


def view(i):
    b = gl['bufferViews'][i]
    offset = 28 + size + b.get('byteOffset', 0)
    return data[offset:offset+b['byteLength']]


def read(i):
    a = gl['accessors'][i]
    typ = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
    width = {'VEC3': 3, 'VEC4': 4, 'VEC2': 2, 'SCALAR': 1, 'MAT4': 16}[a['type']]
    return np.frombuffer(view(a['bufferView']), typ, count=a['count'] * width,
                         offset=a.get('byteOffset', 0)).reshape((-1, width))


def basis(v):
    # Centimetres to metres for positions, +Z to +X for travel. Preserve handedness.
    return v[:, [2, 1, 0]] * [1, 1, -1]


skin = gl['skins'][0]
bind = np.linalg.inv(read(skin['inverseBindMatrices']).reshape((-1, 4, 4)).transpose(0, 2, 1))
joints = basis(bind[:, :3, 3]) * 0.01
textures = [view(i['bufferView']) for i in gl['images']]
vertices, indices, cursor = [], [], 0
for mesh in gl['meshes']:
    prim = mesh['primitives'][0]
    if prim['material'] != 0:  # Skip transparent eye shells. Shade the eyeballs directly.
        continue
    attr = {key: read(i) for key, i in prim['attributes'].items()}
    pos = basis(attr['POSITION']) * 0.01
    count = len(pos)
    weights = attr['WEIGHTS_0'].copy()
    ids = attr['JOINTS_0'].copy()
    # The artist blends the sole into the wrist. Keep the contact patch rigid
    # and fade the original blend in above the pad to stop shear against the floor.
    if mesh['name'].startswith('Base'):
        # Thicken the dark tail tip into a brush around its bind-pose axis.
        tip = pos[:, 0] < -1.028
        x = pos[tip, 0]
        brush = 1 + np.exp(-((x+1.105)/.039)**2) * .96
        y = np.interp(x, [-1.148,-1.0914,-1.039,-1.028], [.288,.2882,.3027,.312])
        pos[tip, 1] = y + (pos[tip, 1]-y) * brush
        pos[tip, 2] *= brush
        for paw in (19, 25, 30, 46):
            mask = np.any(ids == paw, axis=1)
            blend = np.clip((pos[mask, 1] - 0.025) / 0.062, 0, 1)
            weights[mask] = weights[mask] * blend[:, None] + (ids[mask] == paw) * (1 - blend[:, None])
    weights /= weights.sum(axis=1, keepdims=True)
    block = np.zeros((count, 32), dtype='u1')
    block[:, 0:6] = np.rint(pos*20000).astype('<i2', order='C').view('u1')
    block[:, 6] = int(mesh['name'].startswith('Olhos'))
    block[:, 8:11] = np.rint(basis(attr['NORMAL'])*127).astype('i1')
    block[:, 12:15] = np.rint(basis(attr['TANGENT'])*127).astype('i1')
    block[:, 15] = np.rint(attr['TANGENT'][:, 3]*127).astype('i1')
    block[:, 16:20] = np.rint(attr['TEXCOORD_0']*65535).astype('<u2').view('u1')
    block[:, 20:24] = ids
    block[:, 24:32] = np.rint(weights*65535).astype('<u2').view('u1')
    vertices.append(block.tobytes())
    indices.append((read(prim['indices']) + cursor).astype('<u4').tobytes())
    cursor += count

header = struct.pack('<4s6I', b'LEO1', len(joints), cursor, sum(map(len, indices))//4,
                     *map(len, textures))
out.write_bytes(header + joints.astype('<f4').tobytes() + b''.join(vertices + indices + textures))
print(f'{cursor} vertices, {sum(map(len, indices))//12} triangles, {out.stat().st_size} bytes')
