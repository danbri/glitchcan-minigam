"""Sentences of V, T20 or the training with a network of this round, at the recorded times and pitch.  python3 render3.py <ema.pkl> <data.pkl> <out folder> <val|t20|id,id>"""
import pickle, json
from net3 import *
from ctrl import split
import soundfile as sf
full = lambda r: r if r.shape[1] == 29 else jnp.concatenate([r, jnp.full((len(r), 5), -20.), jnp.zeros((len(r), 2))], 1)
def renderer(q, T=360, temp=float(os.environ.get('ZTEMP', 1.))):
    c = const(int(q['args'].get('tube', 43))); SH = jax.tree.map(jnp.asarray, q['SH']); nz = SH['net']['z'].shape[0] if 'z' in SH['net'] else 0; nf = SH['net']['a'].shape[0] - 80; nf -= 22 * (nf > 40); f = jax.jit(lambda i, l, p, g, z, rel: (lambda y, X: (y[0], X))(*engine3(c, full(netz(SH['net'], i, l, p, z if nz else None)[0]), SH['g'], g, [jax.random.PRNGKey(99)], False, rel if 'vb' in SH['g'] else None)))
    def go(d): n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); g = d['gci']; g = g[g > .001]; N = max(900, len(g) + 1) if T < 400 else 1800; g = np.append(g, g[-1] + .008 * np.arange(1, N - len(g) + 1)).astype(np.float32); z = temp * zof(jax.random.PRNGKey(n), jnp.asarray(segs(d)[j][None]), max(nz, 1)); y, X = f(d['idx'][j][None], d['flt'][j][None, :, :nf], d['pr'][j][None], g, z, relpad([[a, r, 1e3, v, h, stopof(d, a)] for a, r, v, h in d.get('rel', [])])); return np.asarray(y)[:int(d['dur'] * 16000)], X
    return go
if __name__ == '__main__':
    q = pickle.load(open(sys.argv[1], 'rb')); D = pickle.load(open(sys.argv[2], 'rb')); U = json.load(open(W + 'ctrl/usable.json')); _, va, te = split(D, U, 1); I = dict(val=va, t20=te).get(sys.argv[4]) or sys.argv[4].split(','); os.makedirs(sys.argv[3], exist_ok=True); go = renderer(q)
    for i in I: y, _ = go(D[i]); sf.write(f'{sys.argv[3]}/{i}.wav', np.clip(y, -1, 1), 16000)
