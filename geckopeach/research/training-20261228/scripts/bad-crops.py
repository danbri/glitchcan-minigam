# The crops of hunt.py that are not finite: which value of the tube program breaks first, and with which areas.   TRACT_SO=<file> python3 bad.py <dir with bad.pkl>
import sys, pickle, ctypes, os
import numpy as np
d = sys.argv[1]; src = open('/home/user/wt-ci-sound/geckopeach/ci/sound/train.py').read().split('# ---- discriminators')[0].replace("assert len(T20) == 20", "assert 1 or len(T20) == 20")
sys.argv = ['/home/user/wt-ci-sound/geckopeach/ci/sound/train.py', d, d + '/none', '0', 'control', '5', '--slow', '--plain']
G = dict(__file__=sys.argv[0], __name__='x'); exec(compile(src, 'train', 'exec'), G)
jax, jnp = G['jax'], G['jnp']; import model as M
o = pickle.load(open(d + '/bad.pkl', 'rb')); Q = jax.tree.map(jnp.asarray, o['Q']); real = M.LIB; cap = []
class Spy:
    tract_vjp = real.tract_vjp
    @staticmethod
    def tract_fwd(g, T, A, lam, w, fl, out, noise, nt):
        real.tract_fwd(g, T, A, lam, w, fl, out, noise, nt); n = g._obj.n
        v = lambda p, k: np.ctypeslib.as_array(ctypes.cast(p, ctypes.POINTER(ctypes.c_float)), (T * k,)).reshape(T, k).copy()
        cap.append((v(A, n), [v(out[i], 2 * 257) for i in range(4)], v(w, n - 22), n))
M.LIB = Spy; tr0, pu0, sp0 = M.tract, M.pulses, M.spec; seen = {}
def cb(name): 
    def f(v): seen.setdefault(name, []).append(np.asarray(v))
    return f
def tr(*a, **k): H, N = tr0(*a, **k); jax.debug.callback(cb('H'), H); jax.debug.callback(cb('Hn'), N); return H, N
def pu(*a, **k): v, f = pu0(*a, **k); jax.debug.callback(cb('v'), v); jax.debug.callback(cb('Rd'), a[2]); return v, f
def lf(Rd, rp, l0=M.lf):
    P = l0(Rd, rp); jax.debug.callback(cb('IN.Rd'), Rd); jax.debug.callback(cb('IN.rp'), rp); [jax.debug.callback(cb('lf.' + k), P[k]) for k in P]; return P
M.tract, M.pulses, M.lf = tr, pu, lf
for b in o['bad']:
    cap.clear(); seen.clear(); bt = {k: jnp.asarray(v) for k, v in b['b'].items()}; j = b['j']
    y = np.asarray(jax.jit(lambda Q, b, m, k, c=G['C_'][j]: G['sound'](Q, b, m, k, True, c)[1])(Q, bt, G['I'][j], jax.random.PRNGKey(b['k']))); jax.effects_barrier()
    A, out, w, n = cap[-1]; i = np.flatnonzero(~np.isfinite(y)); print('\ncrop', G['spk'][j], b['k'], 'not finite:', len(i), 'samples from', i[0], 'to', i[-1], 'frame about', i[0] / 160, i[-1] / 160)
    for k, vs in seen.items():
        for v in vs:
            q = ~np.isfinite(v); 
            if q.any(): print('  ', k, v.shape, 'not finite', int(q.sum()), 'rows', np.unique(np.argwhere(q)[:, 0])[:8].tolist())
    r = np.unique(np.argwhere(~np.isfinite(seen['lf.al'][0]))[:, 0]); print('  Rd', repr(seen['IN.Rd'][0][r]), 'rp', repr(seen['IN.rp'][0]), {k: seen['lf.' + k][0][r].tolist() for k in ('Te', 'Tp', 'eps', 'sh', 'D', 'om')}); print('  Rd range', seen['IN.Rd'][0].min(), seen['IN.Rd'][0].max())
