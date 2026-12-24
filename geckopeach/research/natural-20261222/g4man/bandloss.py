"""The regular and the irregular part of voiced sound by band, as dB levels (the same thing that ../r3net/voicing.py measures), and the distance of two sounds in them.
Five neighbouring periods are stretched to one length (pulse times of the training). Regular part = their mean with weights 1 4 6 4 1; irregular part = what is left with weights 1 -4 6 -4 1. A mean over about five neighbours makes the level of a hiss steady enough for a distance in dB."""
from net3 import *
VB = np.array([[700, 1500], [1500, 2500], [2500, 4000], [4000, 5700], [5700, 7700.]])
_W = jnp.asarray(np.array([[1, 4, 6, 4, 1.], [1, -4, 6, -4, 1.]]) / np.array([[16.], [70 ** .5]]), jnp.float32)
def parts(x, g, pm):
    """(2, N, bands) dB: regular, irregular. x 16 kHz, g closure times, pm (N) 1 = in the middle of five voiced, even periods"""
    n = x.shape[0]; X = jnp.fft.irfft(jnp.pad(jnp.fft.rfft(x), (0, 3 * n // 2)), 4 * n) * 4; T = jnp.append(jnp.diff(g), .008); N = len(g); t = jnp.arange(160) / 160
    j = jnp.clip(jnp.arange(N)[:, None] + jnp.arange(-2, 3), 0, N - 1); p = jnp.clip((g[j][..., None] + T[:, None, None] * t) * 64000, 0, 4 * n - 2); i = p.astype(int); f = p - i; s = X[i] * (1 - f) + X[i + 1] * f
    e = jnp.abs(jnp.fft.rfft(jnp.einsum('aj,njt->ant', _W, s), axis=2) / 160) ** 2; fr = jnp.arange(81)[None] / T[:, None]; lo, hi = jnp.asarray(VB[:, 0]), jnp.asarray(VB[:, 1])
    m = jax.nn.sigmoid((fr[..., None] - lo) / 25) * jax.nn.sigmoid((hi - fr[..., None]) / 25); E = jnp.einsum('anf,nfb->anb', e, m) / (m.sum(1) + 1e-3); q = pm[None, :, None]; sm = lambda v: v + jnp.roll(v, 1, 1) + jnp.roll(v, -1, 1) + .7 * (jnp.roll(v, 2, 1) + jnp.roll(v, -2, 1)); return 10 * jnp.log10(sm(E * q) / jnp.maximum(sm(q), 1) + 1e-9)
def bandloss(y, x, g, pm):
    """mean distance in dB (both parts, all bands), and the signed mean difference (2, bands)"""
    d = parts(y, g, pm) - parts(x, g, pm); w = pm[None, :, None] / (pm.sum() + 1); return jnp.sum((jnp.sqrt(d * d + 1) - 1) * w) / (2 * len(VB)), jnp.sum(d * w, 1)
