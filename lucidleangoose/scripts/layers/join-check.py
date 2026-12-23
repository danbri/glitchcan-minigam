"""Muscles held under the skin form: the rule of src/engine/characters/skin-join.js, measured with numbers only.
CORNERS=1 node scripts/layers/muscles-posed.mjs <folder of the body> <out> <muscles.bin> <volume.bin>, then python3 scripts/layers/join-check.py <folder of the body> <out> [pose ...]
A corner of a muscle cell may not lie nearer to the skin form than at rest, less SLACK; the pull fades with the depth at rest. For each pose: muscle points out of the skin and the deepest, before and after; the pull; cells that turn over."""
import json, os, sys, numpy as np
B, O = sys.argv[1:3]; sys.path.insert(0, B + '/scripts/sdf-body')
from look import Body
raw = lambda f, t: np.fromfile(O + '/' + f, t); SLACK, SOFT, NEAR, FAR, MOST = [float(v) for v in os.environ.get('JOIN', '2.5 1 20 70 30').split()] # mm
cells = raw('cells.raw', np.uint32).reshape(-1, 8); u = raw('places.raw', np.float32).reshape(-1, 3)/8; who = raw('who.raw', np.uint8); names = json.load(open(O + '/groups.json')); rest = [1000*raw('rest%d.raw' % s, np.float32).reshape(-1, 3) for s in (0, 1)]
W = np.stack([np.where(k & 1, u[:, 0], 1-u[:, 0])*np.where(k & 2, u[:, 1], 1-u[:, 1])*np.where(k & 4, u[:, 2], 1-u[:, 2]) for k in range(8)], 1); one = np.unique(cells, axis=0)
points = lambda c: np.einsum('nk,nkd->nd', W, c[cells]); K = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], float)
def slope(body, p, s=1.5):
    v = np.stack([body(p+s*k)[0] for k in K], 1); g = v@K; return g/np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None], v.mean(1)
def size(c): # volume at each corner of a cell, by the three edges there
    q = c[one].reshape(-1, 2, 2, 2, 3); out = []
    for z in (0, 1):
        for y in (0, 1):
            for x in (0, 1): a, b, d = q[:, z, y, 1]-q[:, z, y, 0], q[:, z, 1, x]-q[:, z, 0, x], q[:, 1, y, x]-q[:, 0, y, x]; out.append(np.einsum('nd,nd->n', a, np.cross(b, d)))
    return np.stack(out, 1)
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def pull(body, p, deep, rounds=2):
    q = p.copy(); w = 1-smooth(NEAR, FAR, deep)
    for i in range(rounds):
        n, d = slope(body, q); x = deep+d-SLACK; go = SOFT*np.logaddexp(0, x/SOFT)*w; go = np.where(go < .02, 0, go); q -= n*go[:, None]
    m = q-p; l = np.linalg.norm(m, axis=1); return p+m*(np.minimum(l, MOST)/np.maximum(l, 1e-9))[:, None]
still = Body(json.load(open(O + '/arm0.json')), None, 0)
deep = [-still(r)[0] for r in rest]
for pose in sys.argv[3:] or 'arm0 arm90 arm120 arm150 arm160 knee sit bend overhead'.split():
    body = Body(json.load(open(O + '/%s.json' % pose)), None, 0); say = []
    for s in (0, 1):
        c = 1000*raw('%s-corners%d.f32' % (pose, s), np.float32).reshape(-1, 4)[:, :3].astype(float); held = (rest[s][:, 1] > 100) & (rest[s][:, 1] < 1420) & ((abs(rest[s][:, 2]) < 170) | (rest[s][:, 1] > 870)); q = c.copy(); q[held] = pull(body, c[held], deep[s][held])
        r = points(rest[s]); ok = (r[:, 1] > 100) & (r[:, 1] < 1410) & ((abs(r[:, 2]) < 170) | (r[:, 1] > 885)); a, b = body(points(c)[ok])[0], body(points(q)[ok])[0]; m = np.linalg.norm(q-c, axis=1); i = b.argmax(); sign = np.sign(np.median(size(rest[s])))
        base = abs(size(rest[s])); say.append((int((a > 0).sum()), a.max(), int((b > 0).sum()), b.max(), names[who[ok][i]], np.percentile(m, 95), m.max(), int((sign*size(c)/base < .02).any(1).sum()), int((sign*size(q)/base < .02).any(1).sum())))
    for s, l in enumerate(say): print('%-9s %s out %6d deepest %5.1f mm -> %6d %5.1f mm (%s); pull 95 %% %4.1f most %4.1f mm; cells turned %d -> %d of %d' % (pose, 'right' if not s else 'left ', *l, len(one)))
