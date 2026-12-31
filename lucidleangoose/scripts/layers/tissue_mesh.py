"""Shared SDF cache and transition rims for refined tissue volumes."""
import gzip
import json
import struct
from pathlib import Path
import numpy as np


def load(name):
    data = gzip.decompress(Path(f'public/characters/ana-{name}.bin').read_bytes())
    start = 8 + int.from_bytes(data[4:8], 'little')
    header = json.loads(data[8:start])
    arrays = header['arrays']
    types = dict(Uint16Array='<u2', Uint32Array='<u4', Float32Array='<f4',
                 Uint8Array='u1', Int8Array='i1')
    return header, {k: np.frombuffer(data, types[t], n, start + o) for k, (o, n, t) in arrays.items()}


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


def save(path, arrays, **metadata):
    data = bytearray()
    header = dict(bodies=[], arrays={}, **metadata)
    for key, values in arrays.items():
        data.extend(b'\0' * (-len(data) % 4))
        if values.dtype.kind == 'f':
            assert np.isfinite(values).all()
            kind, dtype = 'Float32Array', '<f4'
        else:
            assert values.min() >= 0 and values.max() < 65536
            kind, dtype = 'Uint16Array', '<u2'
        header['arrays'][key] = [len(data), values.size, kind]
        data.extend(values.astype(dtype).tobytes())
    raw = json.dumps(header).encode()
    raw += b' ' * (-len(raw) % 8)
    Path(path).write_bytes(gzip.compress(b'LGS1'+struct.pack('<I', len(raw))+raw+data, mtime=0))
