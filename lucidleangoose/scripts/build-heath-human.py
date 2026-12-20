"""Retarget two specific, hash-pinned CC BY 4.0 meshes. See docs/people-body/heath-human.md.
Run from lucidleangoose with the Objaverse GLB directory as the only argument.
The build reads rest surfaces and inverse binds. It never reads a motion channel.
"""
import hashlib
import json
import struct
import sys
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation

SOURCES = {
    'F': ('f465652729944a66aed790cd88fa0b0f', '98de0a867c4dfb1ced2e8e38e68bc73bbf2b734a3c97818bbc26df727f0a9f89'),
    'M': ('6da835cb255146fb9efdf0bc8ae1cf09', '2fceb474ccc06e4a8f76b8fc3cc6c436c05312dbda55099bd91a4136bef53889')
}
OUT = Path('docs/studies/picture-house')


def read_asset(path, digest):
    raw = path.read_bytes()
    assert hashlib.sha256(raw).hexdigest() == digest
    size, = struct.unpack_from('<I', raw, 12)
    doc = json.loads(raw[20:20+size])
    assert doc['asset']['extras']['license'].startswith('CC-BY-4.0')
    data = memoryview(raw)[28+size:]

    def view(index):
        v = doc['bufferViews'][index]
        start = v.get('byteOffset', 0)
        return data[start:start+v['byteLength']]

    def read(index):
        a = doc['accessors'][index]
        v = doc['bufferViews'][a['bufferView']]
        d = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']])
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        return np.ndarray((a['count'], n), d, view(a['bufferView']), a.get('byteOffset', 0),
                          (v.get('byteStride', n*d.itemsize), d.itemsize))

    skin, = doc['skins']
    raw_bind = read(skin['inverseBindMatrices']).reshape(-1, 4, 4)
    pivots = np.linalg.inv(raw_bind.transpose(0, 2, 1))[:, :3, 3]
    bones = [doc['nodes'][i]['name'].split(':')[-1].split('_')[0] for i in skin['joints']]
    # +X is forward, +Z is the subject's right. This preserves winding.
    def axes(v):
        return v[:, [2, 1, 0]] * [1, 1, -1]

    shapes, indices, count = [], [], 0
    for m in doc['meshes']:
        for prim in m['primitives']:
            a = {k: read(i) for k, i in prim['attributes'].items()}
            pos = axes(a['POSITION'])
            weights = np.zeros((len(pos), len(bones)))
            np.add.at(weights, (np.arange(len(pos))[:, None], a['JOINTS_0']), a['WEIGHTS_0'])
            mat = doc['materials'][prim['material']]['pbrMetallicRoughness']
            texture = mat.get('baseColorTexture')
            layer = doc['textures'][texture['index']]['source'] if texture else -1
            shapes.append((pos, axes(a['NORMAL']), weights, a['TEXCOORD_0'], np.full(len(pos), layer)))
            indices.append(read(prim['indices']).astype('<u4').ravel()+count)
            count += len(pos)
    images = [view(i['bufferView']) for i in doc['images']]
    return axes(pivots), bones, [np.concatenate(x) for x in zip(*shapes)], np.concatenate(indices), images


def unit(v):
    return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))


def rest_hand(vertices, normals, wrist, rotation, at, names, side, sign, weights):
    """Close the spread fingers of the bind pose into a relaxed hand.

    Each rotation moves its descendants. The hand then travels with the
    forearm. This is a rest fit, with no live grip or independent fingers.
    """
    for finger, curl in zip(('Index', 'Middle', 'Ring', 'Pinky'), (.19, .24, .30, .36)):
        chain = ['Hand'+finger+str(i) for i in range(1, 5)]
        ids = [names.index(side+name) for name in chain]
        knuckle, middle, tip = [rotation @ (at(name)-at('Hand'))+wrist for name in chain[:3]]
        # Reduce the sideways spread seen in the source when the fingers
        # are extended. Flex the two distal joints towards the palm.
        d = middle-knuckle
        spread = -.72*np.arctan2(d[0], -d[1])
        for i, (pivot, angle) in reversed(list(enumerate(zip(
                [knuckle, middle, tip], [curl, curl*1.62, curl*.7])))):
            influence = weights[:, ids[i:]].sum(1)
            active = influence > 0
            w = influence[active, None]
            turn = Rotation.from_rotvec([sign*angle, 0, spread if not i else 0]).as_matrix()
            vertices[active] += w*((vertices[active]-pivot) @ (turn-np.eye(3)).T)
            normals[active] += w*(normals[active] @ (turn-np.eye(3)).T)


def retarget(asset, form):
    joints, names, (points, normals, weights, uv, material), indices, images = asset
    def centre(bone):
        return sum(joints[names.index(side+bone)] for side in ['Left', 'Right'])/2

    hip = centre('UpLeg')
    scale = .88/(hip[1]-centre('Foot')[1])
    # Source bodies have different torso-to-leg ratios. Preserve those ratios
    # and the head shape. Share the lower limb spans with the physical solver.
    base = np.array([0, .88, 0])
    body = (points-hip)*scale+base
    joint = (joints-hip)*scale+base
    out = np.zeros_like(body)
    norm = np.zeros_like(normals)
    # Weights are in the order thigh, shin, foot, upper arm, forearm.
    contributions = np.zeros((len(body), 5))
    signed = np.zeros(len(body))
    for side, sign in [('Left', -1), ('Right', 1)]:
        def at(name):
            return joint[names.index(side+name)]
        # The imported automatic weights let the shank pull the sole through
        # the floor. Transfer that influence to the shoe below the malleoli.
        shin, foot = names.index(side+'Leg'), names.index(side+'Foot')
        rigid = np.clip((at('Foot')[1]+.012-body[:, 1])/.035, 0, 1)
        weights[:, foot] += weights[:, shin]*rigid
        weights[:, shin] *= 1-rigid
        ankle = np.array([0., 0., sign*.0772])
        knee = np.array([-.00554, .42722, sign*.086])
        head = np.array([0., .88, sign*.09353])
        shoulder = np.array([-.009, 1.346, sign*(.173 if form == 'F' else .196)])
        elbow = np.array([-.021, 1.055, sign*(.215 if form == 'F' else .237)])
        wrist = np.array([-.018, .808, sign*(.225 if form == 'F' else .245)])
        for k, (bone, end, start, finish) in enumerate([
                ('UpLeg', 'Leg', head, knee), ('Leg', 'Foot', knee, ankle),
                ('Foot', None, ankle, None), ('Arm', 'ForeArm', shoulder, elbow),
                ('ForeArm', 'Hand', elbow, wrist)]):
            mask = [i for i, name in enumerate(names) if name == side+bone or
                    (k == 2 and name.startswith(side+'Toe')) or
                    (k == 4 and name.startswith(side+'Hand'))]
            w = weights[:, mask].sum(1)
            contributions[:, k] += w
            signed += w*sign
            pivot = at(bone)
            if end:
                a, b = at(end)-pivot, finish-start
                axis = unit(a)
                rotation = Rotation.align_vectors(unit(b), axis)[0].as_matrix()
                # Scale along the bone only. Do not elongate the fingers.
                stretch = np.linalg.norm(b)/np.linalg.norm(a)-1
                length = (body-pivot) @ axis
                if k == 4:
                    length = np.minimum(length, np.linalg.norm(a))
                transformed = (body-pivot + (stretch*length[:, None])*axis) @ rotation.T
                rotated = (normals - stretch/(1+stretch)*(normals@axis)[:, None]*axis) @ rotation.T
            else:
                # Map the actual footwear to both collision pads. A heel on
                # the dress shoe is narrower than the pad. Keep its arch.
                transformed = body-pivot
                contact = transformed[w > .5]
                sole = contact[contact[:, 1] < -.056]
                lo, hi = sole[:, 0].min(), sole[:, 0].max()
                heel = contact[contact[:, 0] < 0, 1].min()
                toe = contact[contact[:, 0] > .075, 1].min()
                x = transformed[:, 0]
                factor = np.where(x < 0, -.055/lo, .16/hi)
                factor = 1+(factor-1)*np.clip(-transformed[:, 1]/.056, 0, 1)
                floor = np.interp(x, [-.025, .095], [heel, toe])
                transformed = np.column_stack([x*factor, transformed[:, 1]*(-.082/floor), transformed[:, 2]])
                rotated = normals
            out += w[:, None]*(start+transformed)
            norm += w[:, None]*unit(rotated)
        rest_hand(out, norm, wrist, rotation, at, names, side, sign, weights)

    torso = (1-contributions.sum(1))[:, None]
    out += torso*body
    norm += torso*normals
    side = np.where(np.abs(signed) > 1e-5, np.sign(signed), np.sign(body[:, 2]))
    # 24 bytes per vertex. Preserve UVs outside [0,1] on repeated hair texture.
    vertex = np.zeros(len(out), dtype=[('point', '<i2', 4), ('normal', 'i1', 4),
                                        ('uv', '<f2', 2), ('links', 'u1', 8)])
    vertex['point'][:, :3] = np.rint(10000*out)
    vertex['point'][:, 3] = side*(material+2)
    vertex['normal'][:, :3] = np.rint(127*unit(norm))
    vertex['uv'] = uv
    vertex['links'][:, :5] = np.rint(255*contributions)
    vertex["links"][:, 5] = 255 if form == "M" else 0
    assert np.isfinite(out).all() and indices.max() < len(out)
    assert np.allclose(weights.sum(1), 1, atol=1e-5)
    assert np.max(np.abs(out)) < 2.1 and vertex.itemsize == 24
    path = OUT / ('heath-human-'+form+'.bin')
    with path.open('wb') as f:
        f.write(struct.pack('<4sIII', b'LGH1', len(out), len(indices), len(images)))
        f.write(vertex.tobytes())
        f.write(indices.tobytes())
        for image in images:
            f.write(struct.pack('<I', len(image)))
            f.write(image)
    print(path, len(out), len(indices)//3, 'triangles, height', round(out[:, 1].max()+.082, 3),
          'm, sha256', hashlib.sha256(path.read_bytes()).hexdigest())


if __name__ == '__main__':
    for label, (asset_id, fingerprint) in SOURCES.items():
        retarget(read_asset(Path(sys.argv[1])/(asset_id+'.glb'), fingerprint), label)
