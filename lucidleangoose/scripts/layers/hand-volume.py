"""Build both hand subdomains from Ana's SDF caches. Run from lucidleangoose.
The two wrist caps are already triangulated by volume.py. Preserve their
vertices and triangles exactly. The shared arm cache is in straight wrist mm.
"""
from pathlib import Path
import json
import subprocess
import sys

import numpy as np
import tetgen
import trimesh


from tissue_mesh import boundary, bridge, load, save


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
    _, arms = load('arms')
    _, trunk = load('tissue')
    arrays = {}
    for n, side in enumerate([1, -1]):
        for key, values in build(side, wrist, cut, arms, trunk).items():
            arrays[key+str(n)] = values
    save(sys.argv[1], arrays, armCount=arms['position'].size//3)
