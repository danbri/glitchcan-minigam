"""The analytic head in C (field.c), much faster than torch for pictures. python3 scripts/sdf-head/field.py <head.json> compares both."""
import ctypes as C, json, os, subprocess, sys, tempfile, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); F = C.c_float
class Op(C.Structure): _fields_ = [(k, C.c_int) for k in ('type', 'cut', 'after', 'a', 'b')] + [('k', F)]
class Prim(C.Structure): _fields_ = [('v', F * 9), ('M', F * 9), ('reach', F)]
class CHead(C.Structure): _fields_ = [('nop', C.c_int), ('nprim', C.c_int), ('nbump', C.c_int), ('op', C.POINTER(Op)), ('prim', C.POINTER(Prim)), ('bump', C.POINTER(Prim)), ('amp', C.POINTER(F)), ('eye', F), ('R', F), ('up', F * 7), ('low', F * 7), ('shell', F * 8), ('crease', F * 5), ('fold', F * 4), ('lidk', F * 2), ('mu', F * 4), ('ml', F * 4), ('mk', F)]
_lib = None
def lib():
    global _lib
    if _lib is None:
        so = os.path.join(tempfile.gettempdir(), 'sdf-head-%d.so' % int(os.path.getmtime(HERE + '/field.c'))); 
        if not os.path.exists(so): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', HERE + '/field.c', '-o', so, '-lm'])
        _lib = C.CDLL(so); _lib.march.restype = C.c_long; _lib.march.argtypes = [C.c_void_p, C.c_void_p, C.c_void_p, C.c_int, F, C.c_void_p, C.c_void_p]
        for k in ('fields', 'slopes'): getattr(_lib, k).argtypes = [C.c_void_p, C.c_void_p, C.c_int, C.c_void_p]
    return _lib
def matrix(v):
    a = np.linalg.norm(v); 
    if a < 1e-9: return np.eye(3)
    x, y, z = v / a; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) * np.cos(a) + np.sin(a) * K + (1 - np.cos(a)) * np.outer([x, y, z], [x, y, z])
FE, FC = np.array([1, 1, -1, 1, 1, 1, -1, -1, 1.]), np.array([1, 1, -1, 1, 1, -1, 1, 1.])
class Field:
    def __init__(self, data):
        self.data = data = json.load(open(data)) if isinstance(data, str) else data; prims, ops, bumps, amp = [], [], [], []
        def ell(v, bump=False): q = Prim(); v = np.array(v, float); lim = .4; v[3:6] = np.maximum(np.abs(v[3:6]), lim); q.v[:] = v; q.M[:] = matrix(v[6:9]).ravel(); q.reach = (3.2 * v[3:6].max()) ** 2; return q
        def cone(v): q = Prim(); q.v[:8] = [*v[:6], abs(v[6]), abs(v[7])]; return q
        for s in data['shapes']:
            m = ell if s['t'] == 'e' else cone; a = len(prims); prims.append(m(s['v'])); b = -1; w = s.get('w')
            if s['s'] == 'pair': b = len(prims); prims.append(m(w if w is not None else np.array(s['v']) * (FE if s['t'] == 'e' else FC)))
            ops.append(Op(int(s['t'] == 'c'), int(s['o'] == '-'), int(bool(s.get('after'))), a, b, s['k']))
        for s in data['bumps']:
            bumps.append(ell(s['v'])); amp.append(s['a'])
            if s['s'] == 'pair': bumps.append(ell(np.array(s['v']) * FE)); amp.append(s['a'])
        self.keep = (Op * len(ops))(*ops), (Prim * len(prims))(*prims), (Prim * max(1, len(bumps)))(*bumps), (F * max(1, len(amp)))(*amp); l, m = data['lids'], data['mouth']
        self.c = CHead(len(ops), len(prims), len(bumps), *self.keep, data['eyes']['at'], data['eyes']['r'], (F * 7)(*l['up']), (F * 7)(*l['low']), (F * 8)(*l['shell']), (F * 5)(*l['crease']), (F * 4)(*l['fold']), (F * 2)(*l['k']), (F * 4)(*m['up']), (F * 4)(*m['low']), m['k'])
    def __call__(self, p): p = np.ascontiguousarray(p, np.float32).reshape(-1, 3); o = np.zeros(len(p), np.float32); lib().fields(C.byref(self.c), p.ctypes.data, len(p), o.ctypes.data); return o
    def slope(self, p): p = np.ascontiguousarray(p, np.float32).reshape(-1, 3); o = np.zeros((len(p), 3), np.float32); lib().slopes(C.byref(self.c), p.ctypes.data, len(p), o.ctypes.data); return o
    def march(self, cam, w, h, rays, scale=.8):
        d, _ = rays(cam, w, h); d = np.ascontiguousarray(d.reshape(-1, 3), np.float32); o = np.asarray(cam['eye'], np.float32); t = np.zeros(len(d), np.float32); s = np.zeros(len(d), np.int32); self.evals = lib().march(C.byref(self.c), o.ctypes.data, d.ctypes.data, len(d), scale, t.ctypes.data, s.ctypes.data); self.steps = s.reshape(h, w)
        hit = t < 1e8; N = np.zeros((len(d), 3)); g = self.slope(o + t[hit, None] * d[hit]); N[hit] = g / np.linalg.norm(g, axis=1, keepdims=True); z = np.where(hit, t * (d @ cam['fw']), np.inf); return z.reshape(h, w), N.reshape(h, w, 3)
if __name__ == '__main__':
    import torch; from model import load
    p = np.random.default_rng(0).uniform((-180, -220, -100), (60, 115, 100), (20000, 3)); a = Field(sys.argv[1])(p)
    with torch.no_grad(): b = load(sys.argv[1])(torch.tensor(p, dtype=torch.float32)).numpy()
    m = np.abs(b) < 30; print('C and torch, greatest difference in mm:', np.abs(a - b)[m].max(), 'of', m.sum(), 'places')
