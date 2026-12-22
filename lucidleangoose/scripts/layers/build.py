"""Build the layers of Ana: python3 scripts/layers/build.py <makehuman> <BodyParts3D> <ana.json from scripts/layers/rest.cjs> <work dir>. Record: docs/people-body/body-layers.md."""
import sys, json, pickle
from pathlib import Path
import numpy as np
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).parent))
import skin, atlas, parts
from atlas import *
mh, bp, dump, work = sys.argv[1:5]; work = Path(work); d = json.load(open(dump)); rest = np.array(d['rest']); frames = json.loads(Path('docs/studies/hands/hand-frames.json').read_text())
def fitted(weight=0, breast=None):
    p, t, q, W, info = skin.body(mh, rest, weight, breast=breast); return p, t, q, W
P, T, Q, W, info = skin.body(mh, rest, .2, girth=1.05); inner = skin.body(mh, rest, .2, girth=1.05, breast=.95)[0]
A = Atlas(bp); k_hand = (rest[17][1]-rest[18][1])/frames[0]['long'] if len(rest) > 18 else (rest[4][1]-rest[5][1])/.08
s, t = landmarks(A, rest, frames, info['foot'] | {'heel': None, 'heel_low': None} | (lambda f: {'heel': f[f[:, 0].argmin()]+[.008, .004, 0], 'heel_low': f[(f[:, 0] < -.01)][f[(f[:, 0] < -.01)][:, 1].argmin()]+[0, .010, 0]})(P[(W[:, 9] > .9) & (P[:, 1] < .05)]), k_hand)
# Trunk and head: middle points of the spine, breast bone, pelvis and skull, against her skin and joints.
def mid(n, i=None): p = A.read(n)[0]; return p
S0 = [mid('manubrium'), mid('xiphoid process'), mid('sacrum'), mid('seventh cervical vertebra'), mid('atlas')]
def ray(x, y, z, d, back):
    """Point of the inner skin at height y and side z, in front (d = 1) or behind."""
    c = inner[(abs(inner[:, 1]-y) < .012) & (abs(inner[:, 2]-z) < .015) & (W[:, 1:7].sum(1) < .3)]; return np.array([(c[:, 0].max() if d > 0 else c[:, 0].min())-d*back, y, z])
hipA = s[np.argmin(np.linalg.norm(t-rest[10], axis=1))]; shA = s[np.argmin(np.linalg.norm(t-rest[2], axis=1))]
up = lambda y: rest[10][1]+(y-hipA[1])*(rest[2][1]-rest[10][1])/(shA[1]-hipA[1])  # same share of the way from hip to shoulder
extra = []
for p, sgn, back, how in ((S0[0], 1, .010, 'top'), (S0[0], 1, .010, 'c'), (S0[1], 1, .014, 'c'), (S0[2], -1, .016, 'c'), (S0[3], -1, .010, 'c'), (A.read('eighth thoracic vertebra')[0], -1, .012, 'c'), (A.read('second lumbar vertebra')[0], -1, .014, 'c')):
    q = p[p[:, 0].argmax() if sgn > 0 else p[:, 0].argmin()].copy() if how == 'c' else p[p[:, 1].argmax()].copy(); q[2] = 0; extra.append((q, ray(0, up(q[1]), 0, sgn, back)))
for y in (.12, .2, .28): pass
s2, t2 = np.array([e[0] for e in extra]), np.array([e[1] for e in extra]); print('trunk landmarks', np.round(np.c_[s2, t2], 3).tolist())
# Head: the skull goes into the present head of the picture by its size.
H = np.array(d['head']['pos']).reshape(-1, 3); kind = np.array(d['head']['kind']).reshape(-1, 4)[:, 0]; Hs = H[(kind < .5)]
brow = Hs[(Hs[:, 1] > 1.55)]; box = np.array([brow.min(0), brow.max(0)]); chin = Hs[(Hs[:, 0] > .055) & (abs(Hs[:, 2]+.012) < .012) & (Hs[:, 1] < 1.56)]; print('head', box, 'n', len(chin))
fr_, oc, pa, man, tem = (A.pair(n)[0] for n in ('frontal bone', 'occipital bone', '@ parietal bone', 'mandible', '@ temporal bone')); np.savez(work/'pre.npz', P=P, T=T, Q=Q, W=W, inner=inner, s=s, t=t, s2=s2, t2=t2, H=Hs, box=box)
print('skull', fr_.max(0), oc.min(0), pa.max(0), man.min(0), man.max(0))
c0 = np.array([.090, 1.537, 0]); c1 = np.array([.020, 1.641, -.012]); r0 = np.array([.092, .101, .0726]); r1 = np.array([.0955, .115, .073]); sk = np.array([[x, y, z] for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) if abs(x)+abs(y)+abs(z) in (1, 2)], float)
s3, t3 = c0+sk*r0*.98, c1+sk*r1*.98
flipz = np.array([1, 1, -1.]); far = t[:, 2] > .02; warp = Warp(np.r_[s, s*flipz, s2, s3], np.r_[t, t*flipz, t2, t3], 1e-7)
# Read, thin out and warp all parts. kind: 0 bone, 1 tendon and ligament, 2 muscle, 3 disc.
LIST = []; bone_of = dict(parts.bones()); budget = lambda area, tone: int(np.clip(area*1e4*tone, 60, 6000))
def put(name, kind, link=None):
    p, tr = A.pair(name); area = trimesh.Trimesh(p, tr, process=False).area; p, tr = A.pair(name, budget(area, {0: 9, 1: 5, 2: 6, 3: 4}[kind])); LIST.append(dict(name=name, kind=kind, link=link, p0=p, tri=tr, p=warp(p)))
for n, l in parts.bones(): put(n, 3 if l.startswith('d:') else 0, l)
for n in parts.TENDONS+parts.MID_TENDONS: put(n, 1)
for n in parts.MUSCLES: put(n, 2)
print(len(LIST), 'parts', sum(len(x['p']) for x in LIST), 'points', sum(len(x['tri']) for x in LIST), 'triangles (one side)')
pickle.dump(dict(LIST=LIST, P=P, T=T, Q=Q, W=W, inner=inner, H=Hs, rest=rest), open(work/'a.pkl', 'wb'))
exec(open(Path(__file__).parent/'fit.py').read())
