"""Bake support lengths for the passive arm fascia from the rigid SDF.
Input and output lengths in metres. No pose or motion data.
"""
import gzip
import json
from pathlib import Path
import struct
import sys

import numpy as np
from scipy.spatial import cKDTree

from tissue_mesh import load


def crossings(q, arrays, i):
    """Zero crossings along voxel edges, including those at brick seams."""
    ids = arrays['map'+str(i)]
    grid = arrays['bricks'+str(i)].reshape(-1, 9, 9, 9)
    active = np.flatnonzero(ids >= 2)
    base = np.stack(np.unravel_index(active, q['size'][::-1]), -1)[:, ::-1]
    values = grid[ids[active]-2].transpose(0, 3, 2, 1)
    points = []
    for axis in range(3):
        lo, hi = np.split(np.take(values, [*range(8), *range(1, 9)], axis+1), 2, axis+1)
        where = np.nonzero((lo < 0) != (hi < 0))
        a = lo[where].astype(float)
        p = (8*base[where[0]] + np.stack(where[1:], -1)).astype(float)
        p[:, axis] += a/(a-hi[where])
        points.append(p*q['h'] + q['lo'])
    return np.vstack(points)


def support(arrays, names, bones, fields):
    shafts = ('humerus', 'radius', 'ulna')
    samples = [crossings(q, fields, i) for i, q in enumerate(bones) if q['name'] in shafts]
    if len(samples) != len(shafts):
        raise ValueError('Expected one mirrored set of rigid arm fields')
    tree = cKDTree(np.vstack(samples))
    x = arrays['node'].reshape(-1, 3).astype(float)
    t = arrays['tet'].reshape(-1, 4)
    b = arrays['bone'].reshape(-1, 4)
    w = arrays['share'].reshape(-1, 4)
    arm = np.array([name.split('/')[0] in shafts for name in names])
    fraction = (w*arm[b]).sum(axis=1)
    free = (arrays['firm'].ravel() == 0) & (fraction > .5)
    # Each vertex owns a quarter of each incident tetrahedron. The
    # centroid of its six barycentric subdivisions has self-weight
    # (1 + 1/2 + 1/3 + 1/4)/4 = 25/48, with the rest shared equally.
    cell, corner = np.nonzero(free[t])
    node = t[cell, corner]
    tet = x[t[cell]]
    v = np.linalg.det(tet[:, 1:]-tet[:, :1])/24
    assert np.all(v > 0)
    p = (13*x[node] + 23*tet.mean(axis=1))/36
    p[:, 2] = np.abs(p[:, 2])
    gap = tree.query(p)[0]
    # Resolve to one equivalent nodal radius. Below that scale the
    # continuum grid cannot distinguish a short fibre from a rigid pin.
    vol = np.bincount(node, v, minlength=len(x))
    radius = np.cbrt(3*vol/(4*np.pi))
    depth = np.zeros(len(x))
    depth[free] = np.bincount(node, v*gap, minlength=len(x))[free]/vol[free]
    depth = np.maximum(depth, radius)
    assert np.isfinite(depth).all() and (depth[free] > 0).all()
    return depth.astype('<f4')


if __name__ == '__main__':
    # Refresh the existing cache without changing its topology or fields.
    h, a = load('tissue')
    rigid, data = load('body-bones')
    a['support'] = support(a, h['volume']['bones'], rigid['bodies'], data)
    blob = bytearray()
    h['arrays']['support'] = [0, 0, 'Float32Array']
    for k, values in a.items():
        h['arrays'][k][:2] = len(blob), values.size
        blob.extend(values.tobytes())
        blob.extend(b'\0'*(-len(blob) % 8))
    raw = json.dumps(h).encode()
    raw += b' '*(-len(raw) % 8)
    Path(sys.argv[1]).write_bytes(gzip.compress(b'LGS1'+struct.pack('<I', len(raw))+raw+blob, mtime=0))
