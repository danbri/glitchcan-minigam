"""Random devices for the training: one linear filter for each crop, the same on our sound and on the recording (README.md section 2).
  H = draws(rng, n)          (n, NF) complex: transfer functions; with probability 1/3 no change, else a random choice of high-pass, equaliser, all-pass, room
  y, x = through(H, y, x)    (n, T) each: both sounds through the same filter, with zeros behind the crop (nothing from outside comes in); one gain for both, so that the recording keeps its level
The filters of the test (../sigchk/device.py) are fixed ones with other noise; none of them is used here."""
import numpy as np, jax, jax.numpy as jnp
from scipy.signal import butter, sosfreqz
FS, NFFT = 16000, 32768; F = np.fft.rfftfreq(NFFT, 1 / FS); NF = len(F)
def minphase(db):
    """complex response of minimum phase for a level curve in dB (NF)"""
    c = np.fft.irfft(db * np.log(10) / 20, NFFT); w = np.zeros(NFFT); w[0] = w[NFFT // 2] = 1; w[1:NFFT // 2] = 2; return np.exp(np.fft.rfft(c * w))
def highpass(rng): return sosfreqz(butter(rng.integers(1, 5), np.exp(rng.uniform(np.log(100), np.log(500))), 'high', fs=FS, output='sos'), 2 * np.pi * F / FS)[1]
def smooth(x, y, at):
    """cubic interpolation (Catmull-Rom) of y at even places x"""
    u = np.clip((at - x[0]) / (x[1] - x[0]), 0, len(x) - 1.001); i = u.astype(int); f = u - i; p = np.r_[y[0], y, y[-1]]; a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
def equaliser(rng): m = lambda f: 2595 * np.log10(1 + f / 700); k = np.linspace(0, m(8000), 9); return minphase(smooth(k, rng.normal(size=9) * rng.uniform(1, 5), m(F)))
def allpass(rng):
    """delay with one random value for each 500 Hz, SD 0 to 1.5 ms; the mean delay is zero, so the frames stay in place"""
    d = rng.normal(size=17) * rng.uniform(0, 1.5e-3); t = smooth(np.arange(17) * 500., d - d.mean(), F); return np.exp(-2j * np.pi * np.r_[0, np.cumsum(.5 * (t[1:] + t[:-1]))] * F[1])
def room(rng):
    rt = np.exp(rng.uniform(np.log(.1), np.log(.5))); n = int(rt * 1.1 * FS); r = rng.standard_normal(n) * 10 ** (-3 * np.arange(n) / FS / rt); r[:rng.integers(16, 160)] = 0; R = np.fft.rfft(r, NFFT) / np.sqrt(1 + (F / np.exp(rng.uniform(np.log(1500), np.log(8000)))) ** 2); e = np.sum(np.fft.irfft(R) ** 2); return 1 + R * np.sqrt(10 ** (-rng.uniform(0, 12) / 10) / e)
KINDS = (highpass, equaliser, allpass, room)
def draw(rng, clean=1 / 3):
    if rng.random() < clean: return np.ones(NF, np.complex64)
    m = 0
    while not np.any(m): m = rng.random(4) < .5
    H = np.ones(NF, complex)
    for k, f in zip(m, KINDS): H = H * f(rng) if k else H
    return H.astype(np.complex64)
def draws(rng, n, clean=1 / 3): return np.stack([draw(rng, clean) for _ in range(n)])
def through(H, y, x):
    f = lambda s: jnp.fft.irfft(jnp.fft.rfft(s, NFFT, axis=1) * H, NFFT, axis=1)[:, :s.shape[1]]; u = f(x); g = jnp.sqrt(((x ** 2).sum(1) + 1e-6) / ((u ** 2).sum(1) + 1e-6))[:, None]; return f(y) * g, u * g
