"""Common preparation of every clip, so that no measure can use level, bandwidth, digital silence or the noise floor. norm(x, fs, seed) -> 16 kHz float32."""
from math import gcd
import numpy as np
from scipy.signal import firwin, fftconvolve, resample_poly
FS = 16000; BAND = firwin(401, [70, 7200], pass_zero=False, fs=FS); LEVEL = 10 ** (-26 / 20); FLOOR = 10 ** (-45 / 20)
def frames_db(x, hop=160):
    n = len(x) // hop; return 10 * np.log10((x[:n * hop].reshape(n, hop) ** 2).mean(1) + 1e-12)
def pink(n, seed):
    r = np.random.default_rng(seed); m = max(n, 64); X = r.standard_normal(m // 2 + 1) + 1j * r.standard_normal(m // 2 + 1); f = np.arange(m // 2 + 1) * FS / m
    X *= np.where((f > 70) & (f < 7200), 1 / np.sqrt(np.maximum(f, 70)), 0); y = np.fft.irfft(X, m)[:n]; return y / np.sqrt((y ** 2).mean() + 1e-20)
def active(x):
    e = frames_db(x); a = e > np.percentile(e, 95) - 25; return a, float(np.sqrt((10 ** (e[a] / 10)).mean()))
def norm(x, fs, seed=0, floor=True):
    x = np.asarray(x, np.float64); x = x.mean(1) if x.ndim > 1 else x
    if fs != FS: g = gcd(FS, int(fs)); x = resample_poly(x, FS // g, int(fs) // g)
    x = fftconvolve(x, BAND, 'same'); a, r = active(x); i = np.flatnonzero(a); s, e = max(0, i[0] * 160 - 800), min(len(x), (i[-1] + 1) * 160 + 1600)
    x = x[s:e] * LEVEL / max(r, 1e-9); w = np.ones(len(x)); k = np.linspace(0, 1, 160); w[:160] = k; w[-160:] = k[::-1]; x = x * w
    if floor: x = x + pink(len(x), seed + 1) * LEVEL * FLOOR
    return np.clip(x, -.99, .99).astype(np.float32)
