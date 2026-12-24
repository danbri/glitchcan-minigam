"""Is the gain in the breath? Sounds of V at the recorded times: a1 with the noise outputs of h1 (a+noise), h1 with those of a1 (h-noise), h1 with less noise in the band that is too strong (h-4dB: fourth of the five bands, about 2.2 to 4.7 kHz).  python3 mixnoise.py <signal dir>"""
import sys, os, json, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../r3net')
W0 = sys.argv[1] + '/'
from net3 import *
from ctrl import split
import soundfile as sf
c = const(43); q = {n: jax.tree.map(jnp.asarray, pickle.load(open(f'{W0}run/{n}/ema.pkl', 'rb'))['SH']) for n in ('a1', 'h1')}; D = pickle.load(open(W0 + 'data-rel2.pkl', 'rb')); U = json.load(open(W + 'ctrl/usable.json')); va = split(D, U, 1)[1]; T = 360
NZ = jnp.zeros(29).at[jnp.asarray([OUT.index('asp'), OUT.index('hf'), 22, 23, 24, 25, 26])].set(1.); B4 = jnp.zeros(29).at[25].set(-4 / 8.686)
@jax.jit
def f(i, l, p, g, rel):
    r = {n: net(q[n]['net'], i, l, p)[0] for n in q}; k = [jax.random.PRNGKey(99)]; e = lambda raw, n, ea=None: engine3(c, raw, {**q[n]['g'], **({'ea': q[ea]['g']['ea']} if ea else {})}, g, k, False, rel)[0][0]
    return dict([('a+noise', e(r['a1'] * (1 - NZ) + r['h1'] * NZ, 'a1', 'h1')), ('h-noise', e(r['h1'] * (1 - NZ) + r['a1'] * NZ, 'h1', 'a1')), ('h-4dB', e(r['h1'] + B4, 'h1')), ('h1', e(r['h1'], 'h1')), ('a1', e(r['a1'], 'a1'))])
for i in va:
    d = D[i]; n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); g = d['gci']; g = g[g > .001]; g = np.append(g, g[-1] + .008 * np.arange(1, 900 - len(g) + 1)).astype(np.float32)
    for m, y in f(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None], g, relpad([[a, r, 1e3, v, h, stopof(d, a)] for a, r, v, h in d['rel']])).items(): os.makedirs(f'{W0}mx/{m}', exist_ok=True); sf.write(f'{W0}mx/{m}/{i}.wav', np.clip(np.asarray(y)[:int(d['dur'] * 16000)], -1, 1), 16000)
