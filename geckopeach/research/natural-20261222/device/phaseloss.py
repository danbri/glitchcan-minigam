"""Phase of the low harmonics of voiced sound at the known pulse times (the measure of harm.py), as a loss. Free of a delay: the phase of harmonic k minus k times that of harmonic 1.
  step = how far it moves from one pulse to the next, against the recording (0 = the source is held as steady as that of the man); place = the phase itself against the recording."""
from net3 import *
KH = np.arange(2, 7)
def rel(x, g):
    """(N, 5) unit complex numbers for H2 to H6, two periods round each pulse, Hann window"""
    n = x.shape[0]; X = jnp.fft.irfft(jnp.pad(jnp.fft.rfft(x), (0, 3 * n // 2)), 4 * n) * 4; a, b = jnp.append(.008, jnp.diff(g)), jnp.append(jnp.diff(g), .008); u = jnp.arange(-64, 64) / 64
    p = jnp.clip((g[:, None] + jnp.where(u < 0, u * a[:, None], u * b[:, None])) * 64000, 0, 4 * n - 2); i = p.astype(int); s = (X[i] * (1 - p + i) + X[i + 1] * (p - i)) * (.5 + .5 * jnp.cos(jnp.pi * u)); E = jnp.exp(-2j * jnp.pi * u[:, None] * jnp.arange(1, 7)) / 64; c = s @ E; c = c / jnp.sqrt(jnp.abs(c) ** 2 + 1e-8); return c[:, 1:] * jnp.conj(c[:, :1]) ** jnp.asarray(KH)
def phaseloss(y, x, g, pm):
    """step, place (mean of 1 - cos of the difference), and the mean size of the step of H2 in degrees, ours and the man"""
    a, b = rel(y, g), rel(x, g); f = lambda c: c[1:] * jnp.conj(c[:-1]); w = pm[:, None]; w2 = w[1:] * w[:-1]; m = lambda v, w: jnp.sum(v * w) / (jnp.sum(w) * v.shape[1] + 1); d = lambda c: jnp.sum(jnp.abs(jnp.angle(jax.lax.stop_gradient(f(c)[:, 0]))) * w2[:, 0]) / (w2.sum() + 1) * 57.3
    return m(1 - (f(a) * jnp.conj(f(b))).real, w2), m(1 - (a * jnp.conj(b)).real, w), d(a), d(b)
