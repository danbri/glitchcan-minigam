"""Refine the neck and head from the shared analytic fields and the skull SDF.
Run from lucidleangoose with the destination LGS1 file as the only argument.
"""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
import pymeshlab as ml
from scipy.ndimage import binary_fill_holes, distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import tetgen
import trimesh

from tissue_mesh import boundary, bridge, load, save

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'sdf-body'))
from look import Body, MODEL

STEP = 2.0  # mm


def exterior(cut):
    code = """import {shapesIn} from './scripts/sdf-body/shapes.mjs'
console.log(JSON.stringify(shapesIn({hand:'straight'})))"""
    data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code]))
    body = Body(data, MODEL['head'], 0)
    # The first plane lies one transition strip above the trunk cut.
    axes = [np.arange(-117, 160, STEP), np.arange(cut+8, 1796, STEP), np.arange(-131, 128, STEP)]
    grid = np.stack(np.meshgrid(*axes, indexing='ij'), -1)
    d = np.empty(grid.shape[:-1], np.float32)
    for i in range(0, len(d), 6):
        g = grid[i:i+6]
        d[i:i+6] = body(g)[0].reshape(g.shape[:-1])
    assert min(d[0].min(), d[-1].min(), d[:, -1].min(), d[:, :, 0].min(), d[:, :, -1].min()) > 0
    return d, grid[0, 0, 0]


def skin(d, lo, count, edge):
    v, t, _, _ = marching_cubes(d, 0, allow_degenerate=False)
    m = trimesh.Trimesh(v*STEP+lo, t)
    m = max(m.split(only_watertight=False, repair=False), key=lambda q: q.area)
    ms = ml.MeshSet()
    ms.add_mesh(ml.Mesh(m.vertices, m.faces))
    ms.meshing_decimation_quadric_edge_collapse(targetfacenum=count, preservetopology=True,
        preservenormal=True, preserveboundary=True, qualitythr=.8)
    # Eliminate slivers around the ears and eyelids before tetrahedralising.
    ms.meshing_isotropic_explicit_remeshing(iterations=5, targetlen=ml.PureValue(edge),
        maxsurfdist=ml.PureValue(1.2), featuredeg=80)
    ms.apply_coord_taubin_smoothing(stepsmoothnum=2)
    m = trimesh.Trimesh(ms.current_mesh().vertex_matrix(), ms.current_mesh().face_matrix())
    m.fix_normals()
    return np.array(m.vertices), np.array(m.faces)


def samples(q, a, i):
    """Zero band of one rigid field, in rest mm."""
    m = a['map'+str(i)]
    ids = np.where(m >= 2)[0]
    c = np.stack(np.unravel_index(ids, q['size'][::-1]), -1)[:, ::-1]
    grid = a['bricks'+str(i)].reshape(-1, 729)[m[ids]-2]
    k, j = np.where(abs(grid) < 24)
    r = np.stack(np.unravel_index(j, (9,)*3), -1)[:, ::-1]
    return (q['lo']+(r+c[k]*8)*q['h'])*1000


def clear_bone(v, q, a, i):
    """Reserve 1 mm over the rigid field after surface decimation.
    Use its signed gradient, including on the concave surface of the lips.
    """
    m, b = a['map'+str(i)], a['bricks'+str(i)].reshape(-1, 9, 9, 9)
    size = np.array(q['size'])

    def distance(x):
        grid = (x*.001-q['lo'])/q['h']
        c = np.clip(np.floor(grid/8).astype(int), 0, size-1)
        ids = m[np.ravel_multi_index(c[:, ::-1].T, size[::-1])]
        active = ids >= 2
        d = np.where(ids == 1, -127., 127.)
        u = np.clip(grid[active]-8*c[active], 0, 8)
        d[active] = map_coordinates(b, np.vstack((ids[active]-2, u[:, ::-1].T)),
                                    output=float, order=1)
        return d*(1000*q['band']/127)

    for _ in range(3):
        gap = 1.-distance(v)
        near = gap > .001
        if not near.any():
            return
        x = v[near]
        g = np.stack([distance(x+e)-distance(x-e) for e in .5*np.eye(3)], axis=1)
        v[near] += g*(gap[near]/np.maximum(.25, (g*g).sum(1)))[:, None]
    assert distance(v).min() > .5


def cranium(lo, d, points):
    # Close foramina before filling the vault. Retain a layer of scalp even
    # where the detailed rigid field approaches the coarse outer surface.
    heads = np.zeros_like(d, dtype=bool)
    heads[tuple(np.rint((points-lo)/STEP).astype(int).T)] = True
    radius = 20/STEP
    full = binary_fill_holes(distance_transform_edt(~heads) <= radius)
    core = np.minimum(distance_transform_edt(full)-radius, (-d-4.7)/STEP)
    core = gaussian_filter(core, 1.1)
    inner, faces = skin(-core, lo, 4700, 9.5)
    assert map_coordinates(d, ((inner-lo)/STEP).T, order=1).max() < -2
    hole = lo+np.array(np.unravel_index(core.argmax(), d.shape))*STEP
    return inner, faces, hole


def build(d, lo, cut, bones):
    v, t = skin(gaussian_filter(d, .56), lo, 13200, 7.4)
    fields, bricks = load('head-bones')
    for i, q in enumerate(fields['bodies']):
        if q['name'] != 'seams':
            clear_bone(v, q, bricks, i)
    # Orient the open surface by its crown.
    if trimesh.Trimesh(v, t, process=False).face_normals[v[t].mean(1)[:, 1] > 1740, 1].mean() < 0:
        t = t[:, ::-1]
    _, trunk = load('tissue')
    x = trunk['node'].reshape(-1, 3)*1000
    f = trunk['skin'].reshape(-1, 3)
    # Smoothing moves the edges of the neck cap down by up to 6 mm.
    caps = np.flatnonzero((x[f, 1] > cut-10).all(1))
    ids, c = np.unique(f[caps], return_inverse=True)
    c = c.reshape(-1, 3)+len(v)
    n = len(v)
    v = np.vstack((v, x[ids]))
    if trimesh.Trimesh(v, c, process=False).face_normals[:, 1].mean() > 0:
        c = c[:, ::-1]
    surface = np.vstack((t, bridge(v, boundary(t), boundary(c)[::-1])))
    outer = np.vstack((surface, c))
    inner, faces, hole = cranium(lo, d, bones['cranium'])
    vertices = np.vstack([v, inner])
    cavity = faces[:, ::-1]+len(v)
    shell = np.vstack([outer, cavity])
    m = trimesh.Trimesh(vertices, shell, process=False)
    assert m.is_volume and trimesh.Trimesh(inner, faces, process=False).is_volume
    gen = tetgen.TetGen(vertices, shell)
    gen.add_hole(hole)
    nodes, cells, *_ = gen.tetrahedralize(switches='pYq1.4/12Q')
    assert np.allclose(nodes[:len(vertices)], vertices)
    det = np.linalg.det(nodes[cells[:, 1:]]-nodes[cells[:, 0:1]])
    assert det.min() > 0 and np.isclose(det.sum()/6, m.volume)
    print(len(nodes), 'nodes', len(cells), 'cells', m.volume/1e6, 'litres')
    return dict(node=nodes, tet=cells, cap=caps, neck=ids, skin=surface, inner=cavity), n


def attachments(a, n, bones):
    # The field defines the geometry. The moving facial landmarks only
    # supply displacement relative to their own rest positions.
    x = a['node']
    _, face = load('head-skin')
    base = face['base'].reshape(-1, 3)*1000
    nearest, indices = cKDTree(base).query(x[:n], k=4)
    w = 1/(1+nearest**2)
    w /= w.sum(1, keepdims=True)
    a['landmark'] = indices
    a['share'] = w
    a['base'] = np.sum(base[indices]*w[:, :, None], axis=1)
    # Distances to independent rigid fields. Keep a smooth transition at
    # each joint. The inner boundary of the scalp belongs to the cranium.
    dist = np.stack([cKDTree(p).query(x)[0] for p in bones.values()], axis=1)
    hard = np.exp(-dist/10)
    hard /= hard.sum(1, keepdims=True)
    hard[np.unique(a['inner'])] = np.eye(len(bones))[0]
    a['link'] = np.argsort(-hard, axis=1)[:, :4]
    weights = np.take_along_axis(hard, a['link'], axis=1)
    a['weight'] = weights/weights.sum(1, keepdims=True)
    a['distance'] = dist.min(1)


if __name__ == '__main__':
    cut = json.loads(Path('scripts/layers/ana-job.json').read_text())['cut']['neck']*1000
    h, a = load('head-bones')
    bones = {q['name']: samples(q, a, i) for i, q in enumerate(h['bodies']) if q['name'] != 'seams'}
    arrays, n = build(*exterior(cut), cut, bones)
    attachments(arrays, n, bones)
    save(sys.argv[1], arrays, exterior=n, fields=list(bones))
