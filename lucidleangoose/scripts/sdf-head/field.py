"""The analytic head as a function of its parameter list. The list is data (head.json); src/engine/ana/analytic-head.js reads the same numbers.

Lengths in mm from the middle between the eyes: x forward, y up, z to the person's right. Parts in this order:
  shapes   ellipsoid 'e' (middle 3, radii 3, turn 3) or round cone 'c' (end 3, end 3, radius, radius), joined '+' or cut '-' with a soft edge k.
           'mid' stands on the middle plane, 'pair' has a mirror image; the two halves of a pair are joined to each other first.
           'one' has no mirror image (the neck of the target is not the same on the two sides).
           'link': the cone starts at the end of the cone before it, with the same radius; the pieces are one tube, and the k of the last piece joins it.
  lids     a shell round each eye ball, the crease above it, and the opening between two curves: angle about the axis of the lids against the side way.
  bumps    soft hills and hollows, amplitude * exp(-q2), added to the distance.
  after    shapes joined or cut after the bumps (nostrils).
  mouth    the cut between two curves over the side way z / 25."""
import ctypes as C, json, os, subprocess, tempfile, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); F = C.c_double; I = C.c_int
class Op(C.Structure): _fields_ = [(k, I) for k in ('type', 'cut', 'after', 'a', 'b', 'kidx', 'hold')] + [('k', F)]
class Prim(C.Structure): _fields_ = [('v', F * 9), ('M', F * 9), ('reach', F), ('idx', I * 9), ('sgn', F * 9)]
class Lid(C.Structure): _fields_ = [('v', F * 33), ('idx', I * 33)]
class CHead(C.Structure): _fields_ = [('nop', I), ('nbump', I), ('op', C.c_void_p), ('prim', C.c_void_p), ('bump', C.c_void_p), ('amp', C.c_void_p), ('ampidx', C.c_void_p), ('eye', F), ('rad', F), ('lid', Lid * 2), ('mouth', F * 15), ('midx', I * 15), ('primD', C.c_void_p), ('bumpD', C.c_void_p)]
_lib = None
def lib():
    global _lib
    if _lib is None:
        so = os.path.join(tempfile.gettempdir(), 'sdf-head-%d.so' % int(os.path.getmtime(HERE + '/field.c')))
        if not os.path.exists(so): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', HERE + '/field.c', '-o', so, '-lm'])
        _lib = C.CDLL(so); V = C.c_void_p; _lib.march.restype = C.c_long; _lib.march.argtypes = [V, V, V, I, F, V, V]; _lib.normal.restype = _lib.cost.restype = F; _lib.normal.argtypes = [V, I, I, I, V, V, V, V, V, V, V]; _lib.cost.argtypes = [V, I, I, V, V, V, V]
        for k in ('fields', 'slopes'): getattr(_lib, k).argtypes = [V, V, I, V]
    return _lib
def matrix(v):
    a = np.linalg.norm(v)
    if a < 1e-9: return np.eye(3)
    x, y, z = v / a; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) * np.cos(a) + np.sin(a) * K + (1 - np.cos(a)) * np.outer([x, y, z], [x, y, z])
FE, FC = np.array([1, 1, -1, 1, 1, 1, -1, -1, 1.]), np.array([1, 1, -1, 1, 1, -1, 1, 1., 1])
ME, MC = np.array([1, 1, 0, 1, 1, 1, 0, 0, 1.]), np.array([1, 1, 0, 1, 1, 0, 1, 1., 0])
LID = [('up', 7), ('low', 7), ('shell', 8), ('crease', 5), ('fold', 4), ('k', 2)]
at = lambda x: x.ctypes.data
class Field:
    """free: also number the parameters, for least squares. uneven: left and right have their own numbers ('v' right, 'w' left)."""
    def __init__(self, data, uneven=False):
        self.data = json.load(open(data)) if isinstance(data, str) else data; self.uneven = uneven; self.x, self.name, self.unit = self.pack(); self.build(self.x)
    def pack(self):
        x, name, unit = [], [], []; d = self.data
        def put(vals, who, units): x.extend(map(float, vals)); name.extend((who, i) for i in range(len(vals))); unit.extend(units)
        for i, s in enumerate(d['shapes']):
            U = [1] * 6 + [.05] * 3 if s['t'] == 'e' else [1] * 8
            put(s['v'], ('shapes', i, 'v'), U); put([s['k']], ('shapes', i, 'k'), [.5])
            if self.uneven and s['s'] == 'pair': put(s.get('w', s['v']), ('shapes', i, 'w'), U)
        for i, s in enumerate(d['bumps']):
            put([*s['v'], s['a']], ('bumps', i, 'v'), [1] * 6 + [.08] * 3 + [.3])
            if self.uneven and s['s'] == 'pair': put([*s.get('w', s['v']), s.get('b', s['a'])], ('bumps', i, 'w'), [1] * 6 + [.08] * 3 + [.3])
        for side in (['lids', 'lids2'] if self.uneven else ['lids']):
            l = d.get(side) or d['lids']; [put(l[k], (side, k), dict(up=[.03] * 7, low=[.03] * 7, shell=[.3] * 8, crease=[.05] * 5, fold=[.2, .03, .1, .1], k=[.5, .2])[k]) for k, n in LID]
        m = d['mouth']; full = lambda v: v if len(v) == 7 else [v[0], 0, v[1], 0, v[2], 0, v[3]]; put([*full(m['up']), *full(m['low']), m['k']], ('mouth',), [.5] * 14 + [.2]); return np.array(x), name, np.array(unit, float)
    def build(self, x, free=False):
        d = self.data; x = self.x = np.asarray(x, float); o = 0; prims, ops, bumps, amp, ampidx = [], [], [], [], []; self.dead = dead = np.zeros(len(x), bool)
        def prim(v, idx, sgn, bump=False, cone=False):
            q = Prim(); v = np.array(v, float)
            if cone: v[6:8] = np.maximum(np.abs(v[6:8]), .4); v[8] = 0
            else: v[3:6] = np.maximum(np.abs(v[3:6]), .4); q.M[:] = matrix(v[6:9]).ravel()
            q.v[:] = v; q.reach = (3.4 * v[3:6].max()) ** 2; q.idx[:] = idx; q.sgn[:] = sgn; return q
        def two(n, pair, cone, bump, out, mid=True, link=False):
            nonlocal o
            flip, mask = (FC, MC) if cone else (FE, ME); v = np.zeros(9); v[:n] = x[o:o + n]; idx = np.full(9, -1); idx[:n] = np.arange(o, o + n); first = len(out)
            if link: a = np.array([0, 1, 2, 6]); q = o - (17 if self.uneven and pair else 9) + np.array([3, 4, 5, 7]); dead[o + a] = True; x[o + a] = v[a] = x[q]; idx[a] = q # the end of the cone before it
            if not pair and mid: v = v * mask; idx = np.where(mask > 0, idx, -1); dead[o:o + n] = mask[:n] == 0
            out.append(prim(v, idx, np.ones(9), bump, cone)); o += n; return first, v, idx, flip
        for i, s in enumerate(d['shapes']):
            hold = i + 1 < len(d['shapes']) and bool(d['shapes'][i + 1].get('link')); cone = s['t'] == 'c'; n = 8 if cone else 9; pair = s['s'] == 'pair'; a, v, idx, flip = two(n, pair, cone, False, prims, s['s'] == 'mid', bool(s.get('link'))); k = o; o += 1; b = -1
            if pair:
                b = len(prims)
                if self.uneven: v = np.zeros(9); v[:n] = x[o:o + n]; idx = np.full(9, -1); idx[:n] = np.arange(o, o + n); o += n
                prims.append(prim(v * flip, idx, flip, False, cone))
            ops.append(Op(int(cone), int(s['o'] == '-'), int(bool(s.get('after'))), a, b, -1 if hold else k, int(hold), max(.05, x[k]))); dead[k] |= hold
        for s in d['bumps']:
            pair = s['s'] == 'pair'; a, v, idx, flip = two(9, pair, False, True, bumps, s['s'] == 'mid'); amp.append(x[o]); ampidx.append(o); o += 1
            if pair:
                if self.uneven: v = x[o:o + 9].copy(); idx = np.arange(o, o + 9); o += 9; amp.append(x[o]); ampidx.append(o); o += 1
                else: amp.append(amp[-1]); ampidx.append(ampidx[-1])
                bumps.append(prim(v * flip, idx, flip, True))
        lids = (Lid * 2)()
        for s in range(2):
            if s == 0 or self.uneven: first = o; o += 33
            lids[s].v[:] = x[first:first + 33]; lids[s].idx[:] = range(first, first + 33)
        mouth, midx = x[o:o + 15].copy(), np.arange(o, o + 15)
        if not self.uneven: odd = np.array([1, 3, 5, 8, 10, 12]); mouth[odd] = 0; midx[odd] = -1; dead[o + odd] = True
        def moved(q, bump):
            out = []
            for j in range(9):
                for e in (-1, 1): v = np.array(q.v[:]); v[j] += e * (1e-4 if j > 5 and (q.M[0] or q.M[4]) else 1e-3); w = Prim(); w.v[:] = v; w.reach = q.reach; w.M[:] = matrix(v[6:9]).ravel() if j > 5 and (q.M[0] or q.M[4]) else q.M[:]; out.append(w)
            return out
        A = lambda T, l: (T * max(1, len(l)))(*l); self.keep = [A(Op, ops), A(Prim, prims), A(Prim, bumps), A(F, amp), A(I, ampidx)]; pd = bd = None
        if free: self.keep += [A(Prim, [w for q in prims for w in moved(q, 0)]), A(Prim, [w for q in bumps for w in moved(q, 1)])]; pd, bd = [C.addressof(z) for z in self.keep[5:7]]
        k = [C.addressof(z) for z in self.keep[:5]]; self.c = CHead(len(ops), len(bumps), *k, d['eyes']['at'], d['eyes']['r'], lids, (F * 15)(*mouth), (I * 15)(*midx), pd, bd); assert o + 15 == len(x); return self
    def write(self):
        """The numbers back into the list."""
        d = self.data; r = lambda v: [round(float(q), 4) for q in v]; o = 0
        for key, i in self.name:
            if i: continue
            j = o; n = next((k for k in range(1, 20) if o + k == len(self.name) or self.name[o + k][0] != key), 1); v = self.x[j:j + n]; o += n
            if key[0] == 'shapes': s = d['shapes'][key[1]]; s[key[2]] = round(float(v[0]), 4) if key[2] == 'k' else r(v * (ME if s['t'] == 'e' else MC[:8]) if s['s'] == 'mid' else v)
            elif key[0] == 'bumps': s = d['bumps'][key[1]]; s[key[2]] = r(v[:9] * (ME if s['s'] == 'mid' else 1)); s['a' if key[2] == 'v' else 'b'] = round(float(v[9]), 4)
            elif key[0] == 'mouth': d['mouth'] = dict(up=r(v[:7]), low=r(v[7:14]), k=round(float(v[14]), 4))
            else: d.setdefault(key[0], {})[key[1]] = r(v)
        return d
    def __call__(self, p): p = np.ascontiguousarray(p, float).reshape(-1, 3); o = np.zeros(len(p)); lib().fields(C.byref(self.c), at(p), len(p), at(o)); return o
    def slope(self, p): p = np.ascontiguousarray(p, float).reshape(-1, 3); o = np.zeros((len(p), 3)); lib().slopes(C.byref(self.c), at(p), len(p), at(o)); return o
    def march(self, cam, w, h, rays, scale=.8):
        d, _ = rays(cam, w, h); d = np.ascontiguousarray(d.reshape(-1, 3), float); o = np.asarray(cam['eye'], float); t = np.zeros(len(d)); s = np.zeros(len(d), np.int32); self.evals = lib().march(C.byref(self.c), at(o), at(d), len(d), scale, at(t), at(s)); self.steps = s.reshape(h, w)
        hit = t < 1e8; N = np.zeros((len(d), 3)); g = self.slope(o + t[hit, None] * d[hit]); N[hit] = g / np.linalg.norm(g, axis=1, keepdims=True); z = np.where(hit, t * (d @ cam['fw']), np.inf); return z.reshape(h, w), N.reshape(h, w, 3)
