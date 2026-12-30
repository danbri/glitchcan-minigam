"""The richer pulses and the breath of arm (b): README.md, section 3. The same tables are made by page.mjs (the numbers go there in a file).
curves(hz): 16 curves over one period (8 bands of harmonics, cosines and sines from the closing), 1025 points. added(): the sound that is added to the pulses, 48 kHz."""
import numpy as np, jax, jax.numpy as jnp
from scipy.signal import firwin
FS = 48000; TOP = 7000.; BANDS = ((100, 1000), (1000, 2500), (2500, 4500), (4500, 7500)); mel = lambda f: 2595 * np.log10(1 + np.asarray(f, float) / 700)
def curves(hz, n=8):
    h = np.arange(1, int(TOP / hz) + 1); m = mel(h * hz); c = np.linspace(mel(100), mel(TOP), n); d = c[1] - c[0]; W = np.maximum(0, 1 - np.abs(m[None] - c[:, None]) / d); W[0, m < c[0]] = 1; u = np.arange(1025) / 1024; C, S = (f(2 * np.pi * h[:, None] * u) / h[:, None] for f in (np.cos, np.sin)); return np.concatenate([W @ C, W @ S]).astype(np.float32)
FIR = np.stack([firwin(257, b, pass_zero=False, fs=FS) for b in BANDS])
def noises(key, table, L):
    """(4, L): white noise -1 to 1 through the four bands"""
    o = jax.random.randint(key, (), 0, table.shape[0] - L - 256); x = jax.lax.dynamic_slice(table, (o,), (L + 256,)); n = 1 << int(np.ceil(np.log2(L + 512))); X = jnp.fft.rfft(x, n); return jnp.fft.irfft(X * jnp.fft.rfft(jnp.asarray(FIR, jnp.float32), n), n)[:, 256:256 + L]
def added(tab, gci, logA, am, br, noise, L):
    """am (N, 16) amounts of each pulse, times its level; br (K, 16) ln of the levels of the breath each 10 ms: 4 bands x 4 parts of the period"""
    ts = jnp.arange(L) / FS; q = jnp.clip(jnp.searchsorted(jax.lax.stop_gradient(gci), ts, side='right') - 1, 0, gci.shape[0] - 2); f = jnp.clip((ts - gci[q]) / (gci[q + 1] - gci[q]), 0, .9999); size = jnp.exp(jnp.clip(logA, -12, 3)); a = size[:, None] * am; w = a[q] * (1 - f)[:, None] + a[q + 1] * f[:, None]; p = f * 1024; i = p.astype(int); u = p - i; v = jnp.sum(w.T * (tab[:, i] * (1 - u) + tab[:, i + 1] * u), 0)
    lv = jnp.interp(ts, gci, jnp.clip(5 * size, 0, 1)); t = ts * 100; k = jnp.clip(t.astype(int), 0, br.shape[0] - 2); g = (t - k)[:, None]; b = jnp.exp(jnp.clip(br, -9, 2)); b = (b[k] * (1 - g) + b[k + 1] * g).reshape(L, 4, 4); z = f * 4; j = z.astype(int); y = (z - j)[:, None]; r = jnp.arange(L); e = b[r, :, j] * (1 - y) + b[r, :, (j + 1) % 4] * y; return v + lv * jnp.sum(e.T * noise, 0)
