"""Arm (e): one change of the model at a time (../constants.md, section 9). All changes are smooth functions of the 29 controls and of the times of the pulses; they start at nothing.
make(names, V, c) -> dict with start, step, limits of the new numbers, and the functions that freevoice.sound2 calls.
  pulse   the form of each pulse (16 amounts: 8 bands, size and phase) follows ALL controls of its moment, their speed, and its own change of period and strength
  breath  the size of the breath over the period (2 bands x 4 slow waves) follows the same
  leak    the folds let sound through into the windpipe; the size of the gap follows softness, level and breath"""
import os, sys
import numpy as np, jax, jax.numpy as jnp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../network-or-engine-20261230/scripts'); import rich
NX, NH = 34, 16
def features(raw, gci):
    """(N, 34) for each pulse: controls (slowly limited), speed of softness and level, ln period, its change, change of the level"""
    t = gci * 100; i = jnp.clip(t.astype(int), 0, raw.shape[0] - 2); f = jnp.clip(t - i, 0, 1)[:, None]; at = lambda z: z[i] * (1 - f) + z[i + 1] * f; r = at(raw); d = at((jnp.roll(raw, -3, 0) - jnp.roll(raw, 3, 0))[:, 20:22] / 2)
    lp = jnp.log(jnp.clip(jnp.diff(gci, append=gci[-1] + .008), .002, .02) / .008); two = lambda v: v - .5 * (jnp.roll(v, 1) + jnp.roll(v, -1)); return jnp.concatenate([jnp.tanh(r / 3), jnp.tanh(d), jnp.stack([2 * lp, jnp.tanh(20 * two(lp)), jnp.tanh(4 * two(r[:, 21]))], 1)], 1)
def make(names, V, c):
    rng = np.random.default_rng(3); o = dict(start={}, step={}, limits={}); TAB = jnp.asarray(rich.curves(100.8)); new = lambda k, v, lo, hi, s: (o['start'].__setitem__(k, jnp.asarray(v, jnp.float32)), o['limits'].__setitem__(k, (np.shape(v), v, lo, hi, s)), o['step'].__setitem__(k, jnp.float32(s)))
    def hidden(p):
        new(p + '1', rng.normal(size=(NX, NH)) / NX ** .5 * 2, -4, 4, .1); new(p + 'b', rng.normal(size=NH) * .5, -4, 4, .1)
        return lambda K, x: jnp.tanh(x @ K[p + '1'] + K[p + 'b'])
    if 'pulse' in names:
        h = hidden('p'); new('p2', np.zeros((NH, 16)), -1.5, 1.5, .03)
        def pulse(E, X, raw, gci, q, ph, amp): am = h(E['K'], features(raw, gci)) @ E['K']['p2']; a = amp[:, :1] * am; w = a[q] * (1 - ph)[:, None] + a[q + 1] * ph[:, None]; return jnp.sum(w.T * V.look1(TAB, ph * 1024, 1024), 0)
        o['pulse'] = pulse
    if 'breath' in names:
        hb = hidden('r'); new('r2', np.zeros((NH, 2, 5)), -1.5, 1.5, .05); u = np.arange(13) / 12; WAVES = jnp.asarray(np.stack([np.ones(13), np.cos(2 * np.pi * u), np.sin(2 * np.pi * u), np.cos(4 * np.pi * u), np.sin(4 * np.pi * u)]), jnp.float32)
        def breath(E, raw, gci, q, ph): g = jnp.clip(jnp.einsum('nh,hbw->nbw', hb(E['K'], features(raw, gci)), E['K']['r2']), -2, 2); w = jnp.stack([jnp.ones_like(ph), jnp.cos(2 * np.pi * ph), jnp.sin(2 * np.pi * ph), jnp.cos(4 * np.pi * ph), jnp.sin(4 * np.pi * ph)]); s = g[q] * (1 - ph)[:, None, None] + g[q + 1] * ph[:, None, None]; return [jnp.exp(jnp.clip(jnp.sum(s[:, b].T * w, 0), -2, 2)) for b in range(2)]
        o['breath'] = breath
    if 'leak' in names:
        new('k', np.array([-9., 0, 0, 0]), np.array([-9., -3, -3, -3]), np.array([0., 3, 3, 3]), np.array([.3, .1, .1, .1]))  # ln of the gap in units of 0.1 cm^2 at rest, and how it follows softness, level, breath
        o['step']['k'] = jnp.asarray([.3, .1, .1, .1], jnp.float32); new('pipe', 17., 12., 21., .3)
        def leak(E, raw, T):
            r = jnp.concatenate([raw, raw[-1:]]); t = jnp.arange(T) / 2; i = t.astype(int); f = (t - i)[:, None]; r = r[i] * (1 - f) + r[i + 1] * f; K = E['K']; ag = .1 * jnp.exp(jnp.clip(K['k'][0] + K['k'][1] * r[:, 20] + K['k'][2] * (r[:, 21] + 2.5) + K['k'][3] * (r[:, 12] + 1), -9, 1)); al = .006 + 1j * 2 * np.pi * V.KHZ * 1000 / 35000; g = -.6 * jnp.exp(-2 * al * K['pipe']); Zt = (1 + g) / (1 - g) / 2.5
            return 1 / (.13 / ag[:, None] + 1j * al.imag[None] * .36 / ag[:, None] + Zt[None])
        o['leak'] = leak
    return o
