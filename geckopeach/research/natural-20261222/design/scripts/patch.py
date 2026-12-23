"""Adds freedoms of the SOURCE to space a of the differentiable copy (../diff/scripts), one at a time. Use: copy ../diff/scripts to a work folder, run `python3 patch.py <folder>`, then
fit.py --cond a with SRC=nb | fl | wv | nb,wv (no SRC = space a unchanged).
  nb: 20 free noise bands, gated by the glottal flow (the noise part of space d)      fl: a free smooth filter, 16 cosines (the filter part of space d; not physical)
  wv: the pulse shape is not only LF: 24 harmonics of the period (amplitude and phase), one shape for the sentence plus 4 learned shapes with tracks"""
import sys
p = sys.argv[1] + '/synth.py'; s = open(p).read()
def r(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
r("import model as M\n", "import model as M\nimport os\nSRC = [v for v in os.environ.get('SRC', '').split(',') if v]\n")
r("    if cond == 'd':\n        P['t']['filt'] = track(np.zeros((K, 16)), K)\n        P['t']['nb'] = track(np.full((K, 20), -4.), K)\n",
  "    if cond == 'd' or 'fl' in SRC: P['t']['filt'] = track(np.zeros((K, 16)), K)\n    if cond == 'd' or 'nb' in SRC: P['t']['nb'] = track(np.full((K, 20), -4.), K)\n"
  "    if 'wv' in SRC:\n        P['g']['w0'] = np.zeros(48, np.float32); P['g']['wb'] = (.02 * np.random.default_rng(1).normal(size=(4, 48))).astype(np.float32); P['t']['wt'] = track(np.zeros((K, 4)), K)\n")
r("    for k in ('filt', 'nb'):\n", "    for k in ('filt', 'nb', 'wt'):\n")
r("for k, v in P['g'].items() if k != 'eq'}", "for k, v in P['g'].items() if k not in ('eq', 'w0', 'wb')}")
r("    k1, k2, k3, k4 = jax.random.split(key, 4)\n", """    if 'wv' in SRC:  # extra pulse shape: harmonics of the period, times the level of the pulse, with no mean
        t = jnp.arange(L) / M.FS; g_ = gci + .0012 * jnp.tanh(p['dt']); q = jnp.clip(jnp.searchsorted(jax.lax.stop_gradient(g_), t, side='right') - 1, 0, g_.shape[0] - 2)
        psi = q + (t - g_[q]) / (g_[q + 1] - g_[q]); C = P['g']['w0'] + fr['wt'] @ P['g']['wb']; C = C * jnp.repeat(1 / jnp.arange(1, 25) ** .5, 2)
        C = jnp.repeat(C, M.HOP, axis=0)[:L]; h = 2 * np.pi * jnp.arange(1, 25)[:, None] * psi[None]
        a_ = jnp.exp(jnp.clip(p['logA'], -12, 3)); lvl = a_[q] * (1 - (psi - q)) + a_[q + 1] * (psi - q)
        v = v + lvl * (jnp.einsum('tk,kt->t', C[:, ::2], jnp.cos(h)) + jnp.einsum('tk,kt->t', C[:, 1::2], jnp.sin(h)))
    k1, k2, k3, k4 = jax.random.split(key, 4)\n""")
r("    if cond == 'd':\n        Y = Y * jnp.exp(jnp.clip(fr['filt'] @ FIB, -2.5, 2.5))\n        Y = Y + ", "    if 'filt' in fr: Y = Y * jnp.exp(jnp.clip(fr['filt'] @ FIB, -2.5, 2.5))\n    if 'nb' in fr:\n        Y = Y + ")
r("if k in ('A', 'filt', 'nb'): continue", "if k in ('A', 'filt', 'nb', 'wt'): continue")
r("    if cond == 'd':\n        s = s + 1e-2 * jnp.mean(X['filt'] ** 2) + .3 * jnp.mean((X['filt'][1:] - X['filt'][:-1]) ** 2) + .03 * jnp.mean((X['nb'][1:] - X['nb'][:-1]) ** 2)\n",
  "    if 'filt' in X: s = s + 1e-2 * jnp.mean(X['filt'] ** 2) + .3 * jnp.mean((X['filt'][1:] - X['filt'][:-1]) ** 2)\n    if 'nb' in X: s = s + .03 * jnp.mean((X['nb'][1:] - X['nb'][:-1]) ** 2)\n    if 'wt' in X: s = s + 1e-2 * jnp.mean(X['wt'] ** 2) + .3 * jnp.mean((X['wt'][1:] - X['wt'][:-1]) ** 2)\n")
open(p, 'w').write(s)
