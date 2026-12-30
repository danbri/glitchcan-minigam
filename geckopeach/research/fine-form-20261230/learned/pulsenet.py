"""The learned source in JAX: conditions of each pulse and chance -> whole pulses -> a white source at 8 kHz. The same in JavaScript: learned-source.js. Record: ../learned.md
Weights W: a GRU of H cells and one more layer; curves [J, 2 M] over two periods, 0 = closing in the middle; persons (4 numbers) are inputs."""
import numpy as np, jax, jax.numpy as jnp
M, J, H, NZ, NB, NQ, FS = 128, 32, 64, 16, 3, 4, 8000 # points of a period; curves; cells; chance numbers; bands of made noise (0 to 1, 1 to 2.2, 2.2 to 4 kHz); knots in a period
NC = 11 + 4; OUT = J + 2 + NB * NQ; HANN = np.float32(.5 + .5 * np.cos(np.pi * np.arange(-M, M) / M))
def init(rng, curves):
    n = lambda a, b, s=1.: jnp.asarray(rng.normal(size=(a, b)) * s / a ** .5, jnp.float32); I = NC + NZ
    o = np.zeros(OUT, np.float32); o[0] = 3.; o[J + 2:] = -3.5; return dict(gx=n(I, 3 * H), gh=n(H, 3 * H, .8), gb=jnp.zeros(3 * H), la=n(H + I, H), lb=jnp.zeros(H), oa=n(H, OUT, .3), ob=jnp.asarray(o), curves=jnp.asarray(curves, jnp.float32))
def cell(W, h, x):
    g = x @ W['gx'] + W['gb']; q = h @ W['gh']; z = jax.nn.sigmoid(g[:, :H] + q[:, :H]); r = jax.nn.sigmoid(g[:, H:2 * H] + q[:, H:2 * H]); n = jnp.tanh(g[:, 2 * H:] + r * q[:, 2 * H:]); h = (1 - z) * h + z * n; return h
def numbers(W, c, z):
    """c [B, K, NC], z [B, K, NZ] -> amounts of the curves, lateness (part of the period), ln of the strength, sizes of the made noise [B, K, NB, NQ]"""
    x = jnp.concatenate([c, z], -1); h, y = jax.lax.scan(lambda h, x: (lambda q: (q, q))(cell(W, h, x)), jnp.zeros((len(c), H)), x.swapaxes(0, 1)); y = y.swapaxes(0, 1); y = jnp.tanh(jnp.concatenate([y, x], -1) @ W['la'] + W['lb']) @ W['oa'] + W['ob']; g = .7 * jnp.tanh(y[..., J + 1:J + 2])
    return y[..., :J] * jnp.exp(g), .12 * jnp.tanh(y[..., J]), g[..., 0], jnp.exp(jnp.clip(y[..., J + 2:], -7, 1.5)).reshape(*c.shape[:2], NB, NQ)
def sound(W, c, z, t, T, j, noise, n, more=False):
    """t, T [B, K] times of the even closings and periods, in samples; j [B, N] the last closing before each sample; noise [B, NB, N] -> [B, N]"""
    a, d, _, G = numbers(W, c, z); w = (a @ W['curves']) * HANN; w = jnp.pad(w, ((0, 0), (0, 0), (1, 2))); K = t.shape[1]; s = jnp.arange(n)[None]; o = 0.
    for q in (-1, 0, 1, 2):
        k = jnp.clip(j + q, 0, K - 1); ok = (j + q >= 0) & (j + q < K); u = (s - jnp.take_along_axis(t + d * T, k, 1)) / jnp.take_along_axis(T, k, 1) * M + M + 1; i = jnp.clip(jnp.floor(u), 0, 2 * M + 1); f = jnp.clip(u - i, 0, 1); i = i.astype(int); b = jnp.arange(len(t))[:, None]; o += jnp.where(ok, w[b, k, i] * (1 - f) + w[b, k, i + 1] * f, 0.)
    p = jnp.clip((s - jnp.take_along_axis(t, jnp.clip(j, 0, K - 1), 1)) / jnp.take_along_axis(T, jnp.clip(j, 0, K - 1), 1), 0, .9999) * NQ + jnp.clip(j, 0, K - 1) * NQ; g = G.transpose(0, 2, 1, 3).reshape(len(t), NB, K * NQ); i = jnp.floor(p).astype(int); f = (p - i)[:, None]; i = i[:, None].repeat(NB, 1); g = jnp.take_along_axis(g, i, 2) * (1 - f) + jnp.take_along_axis(g, jnp.minimum(i + 1, K * NQ - 1), 2) * f
    o = o + (g * noise).sum(1); return (o, d) if more else o
