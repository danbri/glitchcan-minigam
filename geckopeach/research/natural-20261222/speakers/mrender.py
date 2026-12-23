"""Sentences of a speaker at the RECORDED times and pitch with a network of mtrain.py (Python engine).  python3 mrender.py <ema.pkl> <out dir> <V|T20|id,id> <speaker> [mix w,w,w,w] [sections]
Without a mix the speaker's own voice; with a mix the given voice says the speaker's sentences (his times; his pitch stays)."""
import sys, pickle, os
from mnet import *
from mdata import mdata
import soundfile as sf
ck, out, which, sp = sys.argv[1:5]; q = pickle.load(open(ck, 'rb')); Q = jax.tree.map(jnp.asarray, q['SH']); D, tr, va, te = mdata([sp]); mix = [float(v) for v in sys.argv[5].split(',')] if len(sys.argv) > 5 else [float(s == sp) for s in q['spk']]; c = tube(int(sys.argv[6]) if len(sys.argv) > 6 else SECT[sp]); SH = fold(Q, mix); os.makedirs(out, exist_ok=True); T = 360
f = jax.jit(lambda i, l, p, g, rel: engine3(c, net(SH['net'], i, l, p)[0], SH['g'], g, [jax.random.PRNGKey(99)], False, rel)[0][0])
for i in dict(V=va[sp], T20=te[sp]).get(which) or which.split(','):
    d = D[i]; n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); g = d['gci']; g = g[g > .001]; N = 1300; assert len(g) < N and n <= T + 20, (i, len(g), n); g = np.append(g, g[-1] + .008 * np.arange(1, N - len(g) + 1)).astype(np.float32)
    y = f(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None], g, relpad([[a, r, 1e3, v, h, stopof(d, a)] for a, r, v, h in d['rel']])); sf.write(f'{out}/{i}.wav', np.clip(np.asarray(y)[:int(d['dur'] * 16000)], -1, 1), 16000)
