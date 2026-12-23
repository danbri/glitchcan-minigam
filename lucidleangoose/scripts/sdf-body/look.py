"""Clay pictures of the analytic body, always with plain underwear: python3 scripts/sdf-body/look.py <shapes.json> <head.json> <out.png> [height] [views]"""
import ctypes as C, json, os, subprocess, sys, tempfile, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../sdf-head')
from common import *; import field as FD
from field import F, I, Prim, matrix, at
class Part(C.Structure): _fields_ = [(k, I) for k in ('type', 'cut', 'pair', 'group')] + [('k', F), ('q', Prim), ('w', Prim)]
class CBody(C.Structure): _fields_ = [('n', I), ('groups', I), ('part', C.c_void_p), ('join', F * 8), ('head', C.c_void_p), ('origin', F * 3), ('neck', F), ('wear', I), ('lo', F * 3 * 16), ('hi', F * 3 * 16), ('M', F * 12), ('leg', F * 12 * 2)]
ORIGIN = (88.55, 1651.5, -12.5)
def lib():
    so = os.path.join(tempfile.gettempdir(), 'sdf-body-%d-%d.so' % (os.path.getmtime(HERE + '/body.c'), os.path.getmtime(HERE + '/../sdf-head/field.c')))
    if not os.path.exists(so): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', HERE + '/body.c', '-o', so, '-lm'])
    L = C.CDLL(so); V = C.c_void_p; L.look.restype = C.c_long; L.look.argtypes = [V, V, V, I, V, V, V, V, V]; L.values.argtypes = [V, V, I, V, V]; return L
class Body:
    def __init__(self, data, head=None, wear=1):
        self.lib = lib(); parts = [(0, p) for p in data['trunk']] + [(i + 1, p) for i, l in enumerate(data['limbs']) for p in l['parts']]; out = []
        for g, p in parts:
            def prim(l):
                q = Prim(); v = np.zeros(9); v[:len(l)] = l; q.v[:] = v
                if p['t'] == 'e': q.M[:] = matrix(v[6:9]).ravel()
                return q
            out.append(Part(int(p['t'] == 'c'), int(p.get('cut', False)), int(p.get('pair', False)), g, p['k'], prim(p['v']), prim(p.get('w', p['v']))))
        self.parts = (Part * len(out))(*out); self.head = FD.Field(head, True) if head else None; join = [0] + [l['k'] for l in data['limbs']]
        self.c = CBody(len(out), len(join), C.addressof(self.parts), (F * 8)(*join), C.addressof(self.head.c) if head else None, (F * 3)(*ORIGIN), 24, wear)
        for g in range(16):
            lo, hi = np.full(3, 1e9), np.full(3, -1e9)
            for h, p in parts:
                if h != g % 8 or p.get('cut'): continue
                for v in ([p['v'], p.get('w', p['v'])] if h == 0 else [p['w' if g > 7 else 'v']]):
                    v = np.array(v); a = [(v[:3], v[6]), (v[3:6], v[7])] if p['t'] == 'c' else [(v[:3], v[3:6].max())]
                    for m, r in a: lo = np.minimum(lo, m - r); hi = np.maximum(hi, m + r)
            self.c.lo[g][:] = lo; self.c.hi[g][:] = hi
        M = np.eye(4); M[:3] = np.array(data.get('head', M[:3])).reshape(3, 4); M[:3, 3] *= 1000; self.M = M; self.c.M[:] = np.linalg.inv(M)[:3].ravel()
        for s in (0, 1): L = np.eye(4); L[:3] = np.array(data['thigh'][s] if 'thigh' in data else L[:3]).reshape(3, 4); L[:3, 3] *= 1000; self.c.leg[s][:] = np.linalg.inv(L)[:3].ravel()
    def __call__(self, p): p = np.ascontiguousarray(p, float).reshape(-1, 3); o = np.zeros(len(p)); w = np.zeros(len(p), np.int32); self.lib.values(C.byref(self.c), at(p), len(p), at(o), at(w)); return o, w
    def march(self, cam, w, h):
        d, _ = rays(cam, w, h); d = np.ascontiguousarray(d.reshape(-1, 3), float); d[np.abs(d) < 1e-9] = 1e-9; n = len(d); t = np.zeros(n); N = np.zeros((n, 3)); m = np.zeros(n, np.int32); o = np.asarray(cam['eye'], float); lo, hi = np.array([-560., -60, -420]), np.array([720., 1840, 420]); self.evals = self.lib.look(C.byref(self.c), at(o), at(d), n, at(lo), at(hi), at(t), at(N), at(m))
        return np.where(t < 1e8, t * (d @ cam['fw']), np.inf).reshape(h, w), N.reshape(h, w, 3), m.reshape(h, w)
VIEWS.update(back=(180, 0), quarterback=(140, 0))
if __name__ == '__main__':
    B = Body(json.load(open(sys.argv[1])), sys.argv[2]); H = int(sys.argv[4]) if len(sys.argv) > 4 else 700; row = []
    e = json.load(open(sys.argv[2]))['eyes']
    eyes = [(B.M[:3, :3] @ (np.array(ORIGIN) + [0, 0, s * e['at']]) + B.M[:3, 3], e['r']) for s in (1, -1)]
    for v in (sys.argv[5] if len(sys.argv) > 5 else 'front,three-quarter,side,back').split(','):
        name, *z = v.split(':'); a = [float(q) for q in z] # name:half height:middle height:middle side
        half = a[0] if a else 940; aim = (0, a[1] if len(a) > 1 else 900, a[2] if len(a) > 2 else 0); cam = camera(name, far=5000, half=half, aim=aim); W = int(H * (.42 if not a else .8)); D, N, m = B.march(cam, W, H); A = np.where(m[..., None] == 1, (.23, .27, .31), (.62, .45, .37)); D, N, on, E = eyes_over(D, N, cam, eyes, .992); row.append(clay(D, N, cam, np.where(on[..., None], E, A)))
    save(sys.argv[3], [row])
