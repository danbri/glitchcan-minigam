"""Derive the skin cage and shrinkwrap tets from Ana's fields. No asset installation."""
import argparse
import gzip
import hashlib
import json
import os
from pathlib import Path
import struct
import subprocess
import sys

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
MODEL = ROOT / 'src/engine/ana/model.json'
RECIPE = ROOT / 'scripts/layers/ana-job.json'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_volume(path):
    data = gzip.decompress(path.read_bytes())
    if data[:4] != b'LGS1':
        raise ValueError('Expected LGS1')
    end = 8 + struct.unpack_from('<I', data, 4)[0]
    table = json.loads(data[8:end])['arrays']

    def get(key, columns):
        offset, size, kind = table[key]
        dtype = {'Float32Array': '<f4', 'Uint16Array': '<u2'}[kind]
        return np.frombuffer(data, dtype, size, end + offset).reshape(-1, columns)

    return get('node', 3), get('tet', 4), get('skin', 3), get('share', 4)


def validate(nodes, cells, surface, shares):
    if not np.isfinite(nodes).all() or not len(cells) or not len(surface):
        raise ValueError('Empty or nonfinite volume')
    if len(shares) != len(nodes) or not np.allclose(shares.sum(1), 1) or (shares < 0).any():
        raise ValueError('Invalid attachment weights')
    if not np.array_equal(np.unique(cells), np.arange(len(nodes))) or surface.max() >= len(nodes):
        raise ValueError('Dangling or missing node')
    p = nodes[cells].astype(float)
    volumes = np.linalg.det(p[:, 1:] - p[:, :1]) / 6
    if not (volumes > 0).all():
        raise ValueError('Collapsed or inverted rest tetrahedron')
    edges = np.sort(surface[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2), axis=1)
    if not (np.unique(edges, axis=0, return_counts=True)[1] == 2).all():
        raise ValueError('Open or nonmanifold skin')
    # Joint clearance creates internal boundaries, so only check the outer shell.
    faces = np.sort(cells[:, [[0, 1, 2], [1, 2, 3], [0, 2, 3], [0, 1, 3]]].reshape(-1, 3), axis=1)
    face, count = np.unique(faces, axis=0, return_counts=True)
    boundary = set(map(tuple, face[count == 1]))
    shell = set(map(tuple, np.sort(surface, axis=1)))
    if count.max() > 2 or len(shell) != len(surface) or not shell <= boundary:
        raise ValueError('Surface does not bound the tetrahedra')
    return dict(nodes=len(nodes), tets=len(cells), triangles=len(surface),
                litres=float(volumes.sum() * 1000))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out', type=Path, help='new or empty build directory')
    parser.add_argument('--organs', action='store_true')
    args = parser.parse_args()
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()):
        parser.error('Use an empty build directory to avoid mixing generations')
    model = json.loads(MODEL.read_text())
    job = json.loads(RECIPE.read_text())
    sources = [MODEL, RECIPE, Path(__file__).resolve()]
    for name in ['head', 'bones', 'muscles', 'skull', 'joints']:
        path = ROOT / model[name]
        sources.append(path)
        if name != 'head':
            job[name] = str(path)
    for folder, files in [
        ('src/engine/characters', 'skin-shapes.js shoulder-blade.js foot-form.js'),
        ('src/engine/ana', 'suit-body.js'),
        ('src/engine', 'brick-sdf.js'),
        ('scripts/sdf-body', 'cage.mjs cage.py distance.py look.py body.c shapes.mjs poses.mjs hand-surface.py feet.mjs fat.mjs'),
        ('scripts/sdf-head', 'field.c field.py common.py'),
        ('scripts/layers', 'volume.py organs.py muscle-shape.mjs flesh.mjs')]:
        sources.extend(ROOT / folder / f for f in files.split())
    inputs = {str(p.relative_to(ROOT)): digest(p) for p in sources}
    env = dict(os.environ, PYTHON=sys.executable, OPENBLAS_NUM_THREADS='1', OMP_NUM_THREADS='2')
    skin, volume = out / 'skin.bin', out / 'volume.bin'
    job.update(skin=str(skin), out=str(volume))
    recipe = out / 'job.json'
    recipe.write_text(json.dumps(job, indent=2) + '\n')
    subprocess.run(['node', 'scripts/sdf-body/cage.mjs', '34', 'skin', skin],
                   cwd=ROOT, env=env, check=True)
    arms, feet = out / 'arms.bin', out / 'feet.bin'
    env.update(ANA_SKIN=str(skin), ANA_FEET=str(feet))
    for script in ('fat.mjs', 'feet.mjs'):
        subprocess.run(['node', 'scripts/sdf-body/' + script], cwd=ROOT, env=env, check=True)
    subprocess.run([sys.executable, 'scripts/sdf-body/hand-surface.py', arms],
                   cwd=ROOT, env=env, check=True)
    # TetGen can leave diagnostics in the working directory. Keep them in this build.
    def run(name, *extra):
        subprocess.run([sys.executable, '-u', ROOT / 'scripts/layers' / name, recipe, *extra],
                       cwd=out, env=env, check=True)
    run('volume.py')
    stats = validate(*read_volume(volume))
    outputs = [skin, arms, feet, volume]
    if args.organs:
        outputs.append(out / 'organs.bin')
        run('organs.py', outputs[-1], out / 'organs.png')
    if any(digest(ROOT / name) != value for name, value in inputs.items()):
        raise RuntimeError('Model changed during build')
    report = dict(inputs=inputs, outputs={p.name: digest(p) for p in outputs}, rest=stats)
    (out / 'derived.json').write_text(json.dumps(report, indent=2) + '\n')
    print(stats)


if __name__ == '__main__':
    main()
