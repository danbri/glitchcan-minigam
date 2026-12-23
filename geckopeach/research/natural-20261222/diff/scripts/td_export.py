"""SUPERSEDED by ../../tract/controls.py and live.mjs (this pair makes the mouth 5 ms late and interpolates areas; docs/geckopeach-tract-20261223.md).
Fitted tracks of space a or b -> raw input for td_render.mjs (sources at 48 kHz, areas per 5 ms, gains).  python3 td_export.py <js.json> <fit.pkl> <out.bin>"""
import pickle, sys, json
import numpy as np, jax, jax.numpy as jnp
import model as M, synth as S
c = M.Const(sys.argv[1]); q = pickle.load(open(sys.argv[2], 'rb')); T = q['T']; L = T * M.HOP
P, G = q['P'], q['G']; p = P['p']; g = jnp.asarray(q['gci'], jnp.float32)
assert q['cond'] in 'ab'
v, flow = M.pulses(g, .0012 * jnp.tanh(p['dt']), .3 + 2.4 * jax.nn.sigmoid(p['Rd']), jnp.clip(p['logA'], -12, 3), G['rp'], L)
X = {k: jnp.asarray(x) for k, x in q['X'].items()}
fr = {k: np.asarray(S.at_frames(x, T)) for k, x in X.items() if k != 'd'}
k1, k2, k3, k4 = jax.random.split(jax.random.PRNGKey(99), 4)
n1, n2, n3 = (jax.random.uniform(k, (L,), minval=-1, maxval=1) for k in (k1, k2, k3))
lv = jnp.interp(jnp.arange(L) / M.FS, g, jnp.clip(jnp.exp(p['logA']) * 5, 0, 1)); gate = 1 - lv + lv * (.3 + .7 * flow)
def filt(x, Hf):  # (T, NB) filter frames on a 48 kHz signal, output 48 kHz (nothing above 8 kHz)
    Y = np.asarray(M.spec(x, T) * Hf); F = np.zeros((T, M.NF // 2 + 1), complex); F[:, :M.NB - 1] = Y[:, :M.NB - 1]
    y = np.fft.irfft(F, M.NF); o = np.zeros(L + 2 * M.NF)
    for t in range(T): o[t * M.HOP:t * M.HOP + M.NF] += y[t]
    return o[M.HOP:M.HOP + L]
src = np.asarray(v) + filt(n1 * gate, c.aspH * np.exp(fr['asp'])[:, None]) + filt(n2 * gate, c.hfH * np.exp(fr['hf'])[:, None])
col = np.asarray(M.fric_colour(c, jnp.asarray(fr['fc']), jnp.asarray(fr['pk']), jnp.asarray(fr['db'])))
nz = n3 * (1 - .25 * lv * (1 - flow))
nt, no = filt(nz, col * np.exp(fr['fr'])[:, None]), filt(nz, col * np.exp(fr['fout'])[:, None])
bar = filt(v, np.asarray(c.bar)[None] * np.exp(G['bar']) * np.ones((T, 1)))
n = int(round(c.n * G['length']))  # the engine has a fixed section length: another number of sections gives the tract length
u = (np.arange(n) + .5) / n
A = np.stack([np.interp(u, c.u, a) for a in q['A']])
place = np.clip(np.round((fr['place'] + .5) / c.n * n - .5), 1, n - 1)
eq = np.exp(np.clip(np.asarray(P['g']['eq']) @ np.asarray(S.EQB), -2.5, 2.5))
np.concatenate([[T, n], A.ravel(), fr['velum'], fr['lat'], place, src, nt, no + bar]).astype(np.float32).tofile(sys.argv[3])
np.save(sys.argv[3] + '.eq.npy', eq)
