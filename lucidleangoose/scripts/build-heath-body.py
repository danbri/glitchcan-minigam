"""Convert the licensed BodyParts3D 4.0 anatomical reference to mobile-size surfaces.
python3 scripts/build-heath-body.py isa_BP3D_4.0_obj_99.zip
Requires Node, numpy, scipy and fast-simplification 0.2.0. See docs/people-body/heath.md.
"""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import json
import subprocess
import re
import sys
import struct

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from fast_simplification import simplify

root = Path(__file__).resolve().parents[1]
out = root / 'docs/studies/picture-house/heath-body.bin'
archive = ZipFile(sys.argv[1])
parts, positions, triangles, normals, kinds = [], [], [], [], []
fingerprint = sha256()
count = 0
# Explicit musculoskeletal subset only. No organs or exterior skin.
muscles = set(range(1383, 1469)) | set(range(1471, 1523)) | set(range(1524,1555)) | set(range(1590,1599))
muscles -= {1450,1451,1454,1455,1462,1463,1465,1525,1547,1548,1549,1550,1552,1553}
bones = set(range(3152,3396)) | set(range(1254,1286))
driven = {1405:4,1437:5,1439:6,1418:7,1422:8,1431:8,
          1441:9,1442:9,1443:9,1444:10,1433:13,1419:14,1402:15}
tendons = {1392,1423,1424,1448,1471,1476}
# Check the actual solver parameters against the full-resolution right side.
# A nearby tissue surface is a registration check, not an insertion footprint.
routes, knee = json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {paths,kneeOffset} from './src/engine/characters/reflex-balance.js'; console.log(JSON.stringify([paths,kneeOffset]))"], cwd=root))
sites = {
    'plantarflexors': (0, (1405,1437)), 'dorsiflexors': (0, (1439,1439)),
    'hip-extensors': (880, (1418,1418)), 'hip-flexors': (880, (1431,1431)),
    'quadriceps': (1000*knee[1], (1441,1441)), 'knee-flexors': (1000*knee[1], (1444,1444)),
}
assert sorted(p['id'] for p in routes) == sorted(sites)
required = {n for p in routes for n in p['bones']+list(sites[p['id']][1])}
side_paths = json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {lateralPaths} from './src/engine/characters/reflex-lateral.js'; console.log(JSON.stringify(lateralPaths))"], cwd=root))
for path in side_paths:
    required.update([*path['bone'],path['muscle']])
reference = {}
for file in archive.infolist():
    key = Path(file.filename).stem
    match = re.fullmatch(r'FJ(\d+)M?',key)
    if not match:
        continue
    n = int(match[1])
    if n not in muscles and n not in bones:
        continue
    raw = archive.read(file)
    title = raw.split(b'# English name : ')[1].split(b'\n')[0].decode().strip()
    if n < 1383 and 'tooth' not in title.lower():
        continue
    fingerprint.update(raw)
    # Verify the ZIP CRC of every selected element and parse positive OBJ indices.
    v = np.fromstring(b' '.join(re.findall(rb'^v (.+)$',raw,re.M)), sep=' ').reshape(-1,3)
    faces = re.findall(rb'^f (\d+)//\d+ (\d+)//\d+ (\d+)//\d+',raw,re.M)
    assert len(faces) == raw.count(b'\nf ') and faces, key
    f = np.asarray(faces, dtype=np.int32)-1
    assert f.min()>=0 and f.max()<len(v)
    # Rough joint frame using the talar dome and femoral head. The reference
    # is scaled uniformly to the rig's 880 mm ankle-to-hip segment.
    v = v[:,[1,2,0]]*[-1,1,-1]
    v = (v-[77,-7,0])*(880/820)
    if n in required and key==f'FJ{n}':
        reference[n] = v.copy()
    material = driven.get(n,2 if n in tendons else 1 if n in muscles else 0)
    if n in bones:
        link = 1 if re.search('femur|fibula|tibia|patella',title.lower()) else 0 if v[:,1].max()<100 else 2
        # Bones on the left have distinct IDs. Only the soft tissues use
        # the right side's ID with an M suffix. Bind both by anatomical name.
        if title.lower().endswith(' patella'):
            material = 11
        if title.lower().endswith(' femur'):
            material = 12
    else:
        link = 3
        if n in [1383,1384,1385,1386,1387,1388,1389,1390,1391,1398,1399,1400,1407,1412,1413,1424,1445]:
            link = 0
    # Quadric simplification per named element. Keep more resolution on the
    # four active lines and the skeleton around the two moving joints.
    area = np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1).sum()*.5
    budget = 26 if 4<=material<=13 or n in (3152,3288,3259,3365,3387,3282,3280,3385) else 72 if material in (1,14,15) else 50
    limit = max(42,int(area/budget))
    if len(f)>limit:
        v,f = simplify(np.ascontiguousarray(v),f,target_count=limit,agg=6)
    a,b,c = v[f[:,0]],v[f[:,1]],v[f[:,2]]
    vectors = np.cross(b-a,c-a)
    if np.sum(vectors*a)<0:
        f=f[:,::-1]
        vectors*=-1
    norm = np.zeros_like(v)
    for j in range(3):
        np.add.at(norm,f[:,j],vectors)
    norm /= np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-8)
    parts.append((key,title,len(v),len(f)))
    positions.append(v)
    triangles.append(f+count)
    normals.append(norm)
    # Classify complete parts before form variation. Proximity to a hip
    # changes with form and cannot identify fingers during arm swing.
    is_arm = (1466 <= n <= 1518 or
              (n in bones and abs(v[:,2].mean())>165 and v[:,1].min()>550))
    kinds.append(np.full(len(v),link+4*material+(64 if is_arm else 0)))
    count += len(v)

for path in side_paths:
    for j,end in enumerate(('femur','pelvis')):
        v=reference[path['bone'][j]][path['vertex'][j]-1]
        target=np.array(path[end])*1000+[0,880,0]
        gap=np.linalg.norm(reference[path['muscle']]-target,axis=1).min()
        print(f"{path['name']} {end} | bone {np.linalg.norm(v-target):.5f} mm, muscle {gap:.3f} mm")
        assert np.linalg.norm(v-target)<.001 and gap<3

for route in routes:
    height,tissue = sites[route['id']]
    for j,end in enumerate(('from','to')):
        bone = route['bones'][j]
        offset = 1000*knee[0] if route['id'] in ('quadriceps','knee-flexors') else 0
        point = 1000*np.array([*route[end],route['lateral'][2*j]])+[offset,height,0]
        bone_gap,soft_gap = (np.linalg.norm(reference[n]-point,axis=1).min() for n in (bone,tissue[j]))
        print(f"{route['id']} {end} | FJ{bone} {bone_gap:.3f} mm, FJ{tissue[j]} {soft_gap:.3f} mm")
        if bone_gap>.02 or soft_gap>3:
            raise ValueError(f"Check {route['id']} {end} in the unsimplified atlas")

p = np.concatenate(positions)
t = np.concatenate(triangles).astype('<u4')
normal = np.concatenate(normals)
tag = np.concatenate(kinds)
for side in [-1,1]:
    for material in [11,12]:
        height=p[(tag==4*material+1)&(p[:,2]*side>0),1]
        assert height.size and 390<height.min()<410
        assert (430<height.max()<450 if material==11 else 890<height.max()<910)
# Soft local cavity shading from occupied voxels just outside each surface.
voxel = (p-p.min(0))/6+9
field=np.zeros(np.ceil(voxel.max(0)+12).astype(int),np.float32)
field[tuple(np.rint(voxel).astype(int).T)]=1
occlusion = np.zeros(count)
for distance in [1.25,3.5]:
    density=gaussian_filter(field,distance*.65)
    occlusion+=map_coordinates(density,(voxel+distance*normal).T,order=1)
shade=np.clip(1.-1.5*occlusion,.22,1.)
records=np.empty((count,12),np.uint8)
assert np.abs(p).max()<3276
records[:,:8]=np.column_stack((np.rint(p*10),tag)).astype('<i2').view('u1')
records[:,8:]=np.rint(np.column_stack((normal,shade))*127).astype('i1').view('u1')
out.write_bytes(struct.pack('<4I',1,count,len(t)*3,len(parts))+records.tobytes()+t.tobytes())
print('Source SHA256 in archive order',fingerprint.hexdigest())
print(len(parts),'parts',count,'vertices',len(t),'triangles',out.stat().st_size,'bytes')
print('bounds in mm',p.min(0),p.max(0))
print('SHA256',sha256(out.read_bytes()).hexdigest())
