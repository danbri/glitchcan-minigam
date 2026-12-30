"""The learned source in numpy, one pulse after the other (the pattern for learned-source.js).
  W = load(npz);  s = say(W, c, t, T, run, z, noise, fs, n)     c: rows of SEEN + 4 numbers of the person; t, T: even closings and periods, s; z [pulses, NZ]; noise [NB, n]: made noise in the three bands, power 1 for white noise of 8 kHz
  person(W, L) -> the middle numbers of the persons in the file of train.py"""
import numpy as np, pulsenet as G; from scipy.signal import firwin, fftconvolve
def load(f): z = np.load(f); return {k: np.asarray(z[k], float) for k in z.files}
sig = lambda x: 1 / (1 + np.exp(-x))
def numbers(W, c, z, run):
    """-> amounts [pulses, J], late (part of the period), gain (ln), noise [pulses, NB, NQ]"""
    H, J = G.H, G.J; h = np.zeros(H); O = []
    for k in range(len(c)):
        if k == 0 or run[k] != run[k - 1]: h = np.zeros(H)
        x = np.r_[c[k], z[k]]; g = x @ W['gx'] + W['gb']; q = h @ W['gh']; a = sig(g[:H] + q[:H]); r = sig(g[H:2 * H] + q[H:2 * H]); h = (1 - a) * h + a * np.tanh(g[2 * H:] + r * q[2 * H:]); O.append(np.tanh(np.r_[h, x] @ W['la'] + W['lb']) @ W['oa'] + W['ob'])
    y = np.array(O); g = .7 * np.tanh(y[:, J + 1]); return y[:, :J] * np.exp(g)[:, None], .12 * np.tanh(y[:, J]), g, np.exp(np.clip(y[:, J + 2:], -7, 1.5)).reshape(-1, G.NB, G.NQ)
def bands(e, fs=8000):
    """white noise [NB, n] at fs, power 1 -> the three bands as in train.py"""
    m = int(64 * fs / 8000); f = lambda *a, **k: firwin(2 * m + 1, *a, fs=fs, **k) * (fs / 8000) ** .5; F = [f(1000), f((1000, 2200), pass_zero=False), f((2200, 3990), pass_zero=False) if fs > 8000 else f(2200, pass_zero=False)]; return np.stack([fftconvolve(v, h, 'same') for v, h in zip(e, F)])
def say(W, c, t, T, run, z, noise, fs, n, at=None):
    a, late, g, N = numbers(W, c, z, run); w = np.pad((a @ W['curves']) * G.HANN, ((0, 0), (1, 2))); o = np.zeros(n); at = t + late * T if at is None else at; M = G.M
    for k in range(len(t)):
        i = np.arange(max(0, int((at[k] - 1.02 * T[k]) * fs)), min(n, int((at[k] + 1.02 * T[k]) * fs) + 1)); o[i] += np.interp((i / fs - at[k]) / T[k] * M + M + 1, np.arange(2 * M + 3), w[k], 0, 0)
        i = np.arange(max(0, int(np.ceil(t[k] * fs))), min(n, int(np.ceil((t[k + 1] if k + 1 < len(t) and run[k + 1] == run[k] else t[k] + T[k]) * fs)))); p = np.clip((i / fs - t[k]) / T[k], 0, .9999) * G.NQ; q = np.floor(p).astype(int); f = p - q; nx = N[k + 1] if k + 1 < len(t) and run[k + 1] == run[k] else N[k]; e = np.concatenate([N[k], nx[:, :1]], 1); o[i] += ((e[:, q] * (1 - f) + e[:, np.minimum(q + 1, G.NQ)] * f) * noise[:, i]).sum(0)
    return o, at
