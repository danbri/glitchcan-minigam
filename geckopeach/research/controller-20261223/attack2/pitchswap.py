"""C2 and C3: T20 again from the committed network (same/), and with a smooth pitch track, new random jitter and another phase of the pulses (smooth/), and with a constant pitch (mono/).  python3 pitchswap.py <best.pkl> <out dir>"""
import sys, os, json, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/ctrl')
from net import *
from render import renderer
import soundfile as sf
W = '/home/user/wt-diff-dl/'; ck, out = sys.argv[1:3]; D = pickle.load(open(W + 'ctrl/data.pkl', 'rb')); q = pickle.load(open(ck, 'rb')); a = q['args']; c = M.Const(W + 'js/js.json')
go = renderer(c, jax.tree.map(jnp.asarray, q['SH']), dict(sm=tuple(int(v) for v in a['sm'].split(',')), resid=not a['noresid'])); rng = np.random.default_rng(1)
print('values in the network', sum(np.size(v) for v in jax.tree.leaves(q['SH']['net'])), 'in the voice constants', sum(np.size(v) for v in jax.tree.leaves(q['SH']['g'])))
def lf(g, n):  # the two pitch inputs, as cdata.features
    t = np.arange(n) * .01; f = np.interp(t, (g[1:] + g[:-1]) / 2, 1 / np.diff(g)); h = np.hanning(9)[1:-1]; f = np.convolve(np.pad(f, 3, 'edge'), h / h.sum(), 'valid'); l = np.log(f / 120) / .25; return l, np.gradient(l) * 5
for i in open(W + 't20.txt').read().split():
    d = dict(D[i]); n = len(d['idx']); g, v = d['gci'], np.asarray(d['vo']) > 0; l, dl = lf(g, n); assert abs(l - d['flt'][:, 12]).max() < 1e-4, i
    m = v[1:] & v[:-1]; mid = ((g[1:] + g[:-1]) / 2)[m]; f = 1 / np.diff(g)[m]; tt = np.arange(-5, n + 5) * .01; f = np.interp(tt, mid, f); h = np.hanning(9)[1:-1]
    for _ in range(2): f = np.convolve(np.pad(f, 3, 'edge'), h / h.sum(), 'valid')
    e = [-.02 + rng.uniform(0, .008)]
    while e[-1] < d['dur'] + .02: e.append(e[-1] + (1 + .006 * rng.normal()) / np.interp(e[-1], tt, f))
    e = np.array(e); s = dict(d, gci=e, flt=d['flt'].copy()); s['flt'][:, 12], s['flt'][:, 13] = lf(e, n)
    md = float(np.median(1 / np.diff(g)[m])); e = [-.02]
    while e[-1] < d['dur'] + .02: e.append(e[-1] + (1 + .006 * rng.normal()) / md)
    e = np.array(e); f = dict(d, gci=e, flt=d['flt'].copy()); f['flt'][:, 12], f['flt'][:, 13] = lf(e, n)
    for k, z in (('same', d), ('smooth', s), ('mono', f)): os.makedirs(f'{out}/{k}', exist_ok=True); y, _ = go(z); sf.write(f'{out}/{k}/{i}.wav', np.clip(y, -1, 1), 16000)
