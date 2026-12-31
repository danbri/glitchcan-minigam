"""Clay pictures of the analytic body, always in a plain suit from the neck to wrists and ankles: python3 scripts/sdf-body/look.py <shapes.json> <head.json> <out.png> [height] [views]"""
import ctypes as C, json, os, subprocess, sys, tempfile, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../sdf-head')
from common import *; import field as FD
from field import F, I, Prim, matrix, at
class Line(C.Structure): _fields_ = [(k, F * 3) for k in 'odfs'] + [('lo', F), ('hi', F), ('cap', F * 2), ('row', F * 7 * 33)]
class Part(C.Structure): _fields_ = [(k, I) for k in ('type', 'cut', 'pair', 'group', 'rest')] + [('k', F), ('high', F), ('highw', F), ('q', Prim), ('w', Prim), ('a', Line), ('b', Line)]
class CBody(C.Structure): _fields_ = [('n', I), ('groups', I), ('part', C.c_void_p), ('join', F * 8), ('reach', F * 2 * 8), ('head', C.c_void_p), ('origin', F * 3), ('neck', F), ('wear', I), ('lo', F * 3 * 16), ('hi', F * 3 * 16), ('M', F * 12), ('cuff', F * 12 * 4), ('len', F * 2), ('arc', F * 16 * 21 * 16), ('hair', F)]
with open(HERE + '/../../src/engine/ana/model.json') as f:
    MODEL = json.load(f)
ORIGIN = tuple(MODEL['headOriginMm'])
def lib():
    so = os.path.join(tempfile.gettempdir(), 'sdf-body-%d-%d.so' % (os.path.getmtime(HERE + '/body.c'), os.path.getmtime(HERE + '/../sdf-head/field.c')))
    if not os.path.exists(so): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', HERE + '/body.c', '-o', so, '-lm'])
    L = C.CDLL(so); V = C.c_void_p; L.look.restype = C.c_long; L.look.argtypes = [V, V, V, I, V, V, V, V, V]; L.values.argtypes = [V, V, I, V, V]; return L
def back(M): Q = np.eye(4); Q[:3] = np.array(M).reshape(3, 4); Q[:3, 3] *= 1000; return Q, np.linalg.inv(Q)[:3].ravel()
class Body:
    """data: the list of scripts/sdf-body/shapes.mjs. wear 1: plain suit from the neck to wrists and ankles (a colour); hair 1: plain clay hair, only for pictures."""
    def __init__(self, data, head=None, wear=1, hair=0):
        self.lib = lib(); parts = [(0, p) for p in data['trunk']] + [(i + 1, p) for i, l in enumerate(data['limbs']) for p in l['parts']]; out = []
        for g, p in parts:
            def prim(l):
                q = Prim()
                if p['t'] == 's': return q
                v = np.zeros(9); v[:len(l)] = l; q.v[:] = v
                if p['t'] in 'eb': q.M[:] = matrix(v[6:9]).ravel(); q.reach = (3.2 * v[3:6].max()) ** 2
                return q
            def line(l, tab):
                q = Line()
                if p['t'] == 's':
                    for i, k in enumerate('odfs'): getattr(q, k)[:] = l[3 * i:3 * i + 3]
                    q.lo, q.hi = tab['lo'], tab['hi']; q.cap[:] = p['caps']
                    for i, r in enumerate(tab['rows']): q.row[i][:] = r
                return q
            w = p.get('w', p['v']); out.append(Part('ecsb'.index(p['t']), int(p.get('cut', False)), int(p.get('pair', False)), g, int(p.get('rest', p.get('over', False))), p['k'], p.get('high', 0), p.get('highw', p.get('high', 0)), prim(p['v']), prim(w), line(p['v'], p.get('tab')), line(w, p.get('tabw', p.get('tab')))))
        self.parts = (Part * len(out))(*out); self.head = FD.Field(head, True) if head else None; join = [0] + [l['k'] for l in data['limbs']]
        self.c = CBody(len(out), len(join), C.addressof(self.parts), (F * 8)(*join), (F * 2 * 8)(*[(F * 2)(*q) for q in [(0, 1)] + [l['reach'] for l in data['limbs']]]), C.addressof(self.head.c) if head else None, (F * 3)(*ORIGIN), 40, wear); self.c.hair = hair; self.lo, self.hi = np.full(3, 1e9), np.full(3, -1e9)
        for g in range(16):
            l = data['limbs'][g % 8 - 1] if 0 < g % 8 <= len(data['limbs']) else None
            if not l and g: continue
            lo, hi = l['box'][g // 8] if l else data['box']; self.c.lo[g][:] = lo; self.c.hi[g][:] = hi
            for i, q in enumerate(l['arcs'][g // 8] if l else data['arc']): self.c.arc[g][i][:] = q
            if l: self.lo = np.minimum(self.lo, lo); self.hi = np.maximum(self.hi, hi)
        self.M, m = back(data['head']); self.c.M[:] = m; self.c.len[:] = data['cuffs']
        for i in range(4): self.c.cuff[i][:] = back(data['cuff'][i])[1]
        c = self.M[:3, :3] @ [0, 1600, 0] + self.M[:3, 3]; self.lo = np.minimum(self.lo, c - 260); self.hi = np.maximum(self.hi, c + 260)
    def __call__(self, p): p = np.ascontiguousarray(p, float).reshape(-1, 3); o = np.zeros(len(p)); w = np.zeros(len(p), np.int32); self.lib.values(C.byref(self.c), at(p), len(p), at(o), at(w)); return o, w
    def march(self, cam, w, h):
        d, _ = rays(cam, w, h); d = np.ascontiguousarray(d.reshape(-1, 3), float); d[np.abs(d) < 1e-9] = 1e-9; n = len(d); t = np.zeros(n); N = np.zeros((n, 3)); m = np.zeros(n, np.int32); o = np.asarray(cam['eye'], float); self.evals = self.lib.look(C.byref(self.c), at(o), at(d), n, at(self.lo), at(self.hi), at(t), at(N), at(m))
        return np.where(t < 1e8, t * (d @ cam['fw']), np.inf).reshape(h, w), N.reshape(h, w, 3), m.reshape(h, w)
VIEWS.update(back=(180, 0), quarterback=(140, 0))
if __name__ == '__main__':
    B = Body(json.load(open(sys.argv[1])), sys.argv[2], 1, 1); H = int(sys.argv[4]) if len(sys.argv) > 4 else 700; row = []
    e = json.load(open(sys.argv[2]))['eyes']
    eyes = [(B.M[:3, :3] @ (np.array(ORIGIN) + [0, 0, s * e['at']]) + B.M[:3, 3], e['r']) for s in (1, -1)]
    for v in (sys.argv[5] if len(sys.argv) > 5 else 'front,three-quarter,side,back').split(','):
        name, *z = v.split(':'); a = [float(q) for q in z] # name:half height:middle height:middle side:middle forward
        half = a[0] if a else 940; aim = (a[3] if len(a) > 3 else 0, a[1] if len(a) > 1 else 900, a[2] if len(a) > 2 else 0); cam = camera(name, far=5000, half=half, aim=aim); W = int(H * (.42 if not a else .8)); D, N, m = B.march(cam, W, H); A = np.where(m[..., None] == 1, (.36, .40, .44), np.where(m[..., None] == 3, (.17, .10, .07), (.62, .45, .37))); D, N, on, E = eyes_over(D, N, cam, eyes, .992); row.append(clay(D, N, cam, np.where(on[..., None], E, A)))
    save(sys.argv[3], [row])
