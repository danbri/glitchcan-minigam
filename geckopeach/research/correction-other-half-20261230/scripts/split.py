"""The distance that knows where the pulses belong. Over about 1 kHz the learning cannot decide by itself if a sound is made by pulses or by noise (README.md, section 7). So we say it: `part(f)` of the teacher's power
in a voiced period must come from the pulses, the rest from the noise. The complex value of the spectra counts only under about 1.5 kHz, where our pulses can agree with his."""
from model import *
_f = lambda n: np.arange(n // 2 + 1) * FS / n
def low(n, a=1000., b=2000.): return jnp.asarray(np.clip((b - _f(n)) / (b - a), 0, 1), jnp.float32)
def distance2(a, b, cx=.5):
    d = 0.
    for n, (A, c), (B, _) in zip(WIN, a, b): ma, mb = (jnp.sqrt(jnp.abs(Z) ** 2 + 1e-9) for Z in (A, B)); la, lb = (jnp.log(m + .004) for m in (ma, mb)); d += jnp.sqrt((c * (la - lb) ** 2).sum(-1) + 1e-6).mean() + (c * jnp.abs(ma - mb)).sum(-1).mean() + cx * jnp.sqrt((c * low(n) * jnp.abs(A - B) ** 2).sum(-1) + 1e-6).mean()
    return d / len(WIN)
CP, CN = (back := (lambda n: 700 * (10 ** (np.linspace(mel(60), mel(7600), n) / 2595) - 1)))(BANDS), back(NB)
def part(f, p1=.9, p2=.75, bottom=1.): return np.interp(f, [900, 1300, 2300, 3000], [bottom, p1, p1, p2])
def powers(x, g, T, half, n, K, bands):
    """power of x in smooth bands, at K places of each period: (batch, P K, bands)"""
    B, P = g.shape; q = (g[..., None] + T[..., None] * jnp.arange(K) / K).reshape(B, K * P); d = jnp.repeat(T / K, K, 1); db = jnp.concatenate([(T[:, :1]) / K, d[:, :-1]], 1); S = spread(bands, n // 2 + 1); return jnp.abs(jnp.fft.rfft(pieces(x, q, db, d, half, n)[0], axis=-1)) ** 2 @ (S / S.sum(1, keepdims=True)).T
def shares(y, z, t, b, p1=.9, p2=.75):
    """mean error (ln of the size) of the pulses y and of the noise z against their parts of the teacher t, over 1 kHz; voiced or not from Q"""
    vo = jnp.clip(2 * b['Q'][..., 5] - .5, 0, 1); m = b['m']; ap = jnp.asarray(part(CP, p1, p2), jnp.float32); an = jnp.asarray(1 - part(CN, p1, p2), jnp.float32); up, un = (jnp.asarray(np.clip((c - 900) / 300, 0, 1) * (c < 7300), jnp.float32) for c in (CP, CN))
    X, Y = (powers(s, b['g'], b['T'], HALFW, 1024, 1, BANDS) for s in (t, y)); e = 1e-4 * X.mean((0, 1)) + 1e-9; w = (vo * m)[..., None] * up; lp = (w * .5 * jnp.abs(jnp.log((Y + e) / (ap * X + e)))).sum() / (w.sum() + 1.)
    X, Y = (powers(s, b['g'], b['T'], 80, 512, 4, NB) for s in (t, z)); e = 1e-4 * X.mean((0, 1)) + 1e-9; v4, m4 = (jnp.repeat(k, 4, 1)[..., None] for k in (vo, m)); a = v4 * an + (1 - v4); w = m4 * un; return lp + (w * .5 * jnp.abs(jnp.log((Y + e) / (a * X + e)))).sum() / (w.sum() + 1.)
