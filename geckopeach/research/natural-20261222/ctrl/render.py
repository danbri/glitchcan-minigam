"""Render sentences with a trained controller (or the planner alone).  python3 render.py <js.json> <data.pkl> <run dir>/best.pkl <out folder> <ids or t20 or val or train:n>"""
import sys, json, os, pickle
from net import *
import soundfile as sf
def ids_of(s, D, U):
    from ctrl import split
    tr, va, te = split(D, U, int(s[6:]) if s.startswith('train:') else 1); return te if s == 't20' else va if s == 'val' else tr if s.startswith('train:') else s.split(',')
def renderer(c, SH, kw, T=360):
    f = jax.jit(lambda i, l, p, g: engine_any(c, net(SH['net'], i, l, p, **kw)[0], SH['g'], g, jax.random.PRNGKey(99)))
    def go(d):
        n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); g = d['gci']; g = g[g > .001]; N = max(900, len(g) + 1) if T < 400 else 1800; g = np.append(g, g[-1] + .008 * np.arange(1, N - len(g) + 1)).astype(np.float32); y, X = f(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None], g); return np.asarray(y)[:int(d['dur'] * 16000)], X
    return go
if __name__ == '__main__':
    js, data, ck, out, which = sys.argv[1:6]; c = M.Const(js); D = pickle.load(open(data, 'rb')); U = json.load(open(os.path.dirname(data) + '/usable.json')); q = pickle.load(open(ck, 'rb')); a = q['args']; os.makedirs(out, exist_ok=True)
    go = renderer(c, jax.tree.map(jnp.asarray, q['SH']), dict(sm=tuple(int(v) for v in a['sm'].split(',')), resid=not a['noresid']))
    for i in ids_of(which, D, U): y, _ = go(D[i]); sf.write(f'{out}/{i}.wav', np.clip(y, -1, 1), 16000)
