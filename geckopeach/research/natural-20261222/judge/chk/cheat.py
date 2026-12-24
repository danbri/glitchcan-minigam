#!/usr/bin/env python3
"""C5 of CHECK.md: cheats without World on our own clips.   python3 cheat.py <folder of WAV> <out>  -> <out>/<cheat>/*.wav, the first 20 files"""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, glob, numpy as np, soundfile as sf
from scipy.signal import stft, istft, firwin, fftconvolve
from scipy.ndimage import gaussian_filter1d as G
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/..', H + '/../../ear/scripts']; from norm import norm, pink, LEVEL; from vary import analyse
def gain(x, g):   # g [frames of 5 ms, 513], log power
    X = stft(x, 16000, nperseg=640, noverlap=560, nfft=1024)[2]; m = min(X.shape[1], len(g)); X[:, :m] *= np.exp(g[:m].T / 2); return istft(X, 16000, nperseg=640, noverlap=560, nfft=1024)[1][:len(x)]
def smooth(x, ms): f0, t, sp = analyse(x); E = np.log(sp + 1e-14); s = G(E, ms / 5 / 2.355, axis=0); d = s - E; d += (np.log(np.exp(E).mean(1)) - np.log(np.exp(s).mean(1)))[:, None]; return gain(x, np.clip(d, -5, 5))
def wsola(x, k, w=480, r=160):
    """k > 1 = slower, the pitch stays"""
    hs = w // 2; ha = hs / k; n = int((len(x) - w - 2 * r) / ha); y = np.zeros(n * hs + w); W = np.hanning(w + 1)[:w]; p = r; x = np.pad(x, (r, w + 2 * r))
    for i in range(n):
        y[i * hs:i * hs + w] += x[p:p + w] * W; t = x[p + hs:p + hs + w]; c = int((i + 1) * ha) + r; s = x[c - r:c + r + w]; q = np.correlate(s, t, 'valid'); e = np.sqrt(np.convolve(s ** 2, np.ones(w), 'valid') + 1e-9); p = c - r + int(np.argmax(q / e))
    return y
def make(x, a, r):
    f = np.fft.rfftfreq(1024, 1 / 16000)
    if a == 'same': return x
    if a == 'smooth60': return smooth(x, 60)
    if a == 'noise30': return x + pink(len(x), int(r.integers(1e6))) * LEVEL * 10 ** -1.5
    if a == 'high25': n = fftconvolve(r.standard_normal(len(x)), firwin(201, 4000, pass_zero=False, fs=16000), 'same'); return x + n / n.std() * LEVEL * 10 ** -1.25
    if a == 'jumps2': n = len(x) // 80 + 9; i = np.cumsum(r.integers(16, 41, n)); g = np.repeat(r.normal(0, 2, n), np.diff(np.r_[0, i]))[:n]; return gain(x, np.repeat(g[:, None] * np.log(10) / 10, 513, 1))
    if a[:4] == 'time': return wsola(x, float(a[4:]))
    if a == 'tilt4comp': return make(make(x, 'tilt4', r), 'comp', r)
    if a[:4] == 'tilt': n = len(x) // 80 + 9; return gain(x, np.repeat((float(a[4:]) * np.log(10) / 10 * np.clip(np.log2(np.maximum(f, 1) / 1000), 0, 2) / 2)[None], n, 0))
    if a == 'room': n = 4000; h = r.standard_normal(n) * np.exp(-6.9 * np.arange(n) / 16000 / .25); h *= .3 / np.sqrt((h ** 2).sum()); h[0] = 1; return fftconvolve(x, h)[:len(x)]
    if a == 'comp': e = np.sqrt(G(x ** 2, 160)) + 1e-6; m = e.max(); return x * (np.maximum(e, m * .02) / m) ** -.4
A = sys.argv[3:] or ['same', 'smooth60', 'noise30', 'high25', 'jumps2', 'time1.15', 'time1.3', 'time0.87', 'tilt4', 'tilt-4', 'room', 'comp']
if __name__ == '__main__':
    for i, f in enumerate((lambda q: q if len(q) == 20 else q[::2][:20])(sorted(glob.glob(sys.argv[1] + '/*.wav')))):
        x, fs = sf.read(f); x = norm(x, fs, 1, floor=False)[:150000].astype(np.float64)
        for j, a in enumerate(A): y = make(x, a, np.random.default_rng(99 * i + j)); y = y * min(1, .98 / np.abs(y).max()); os.makedirs(f'{sys.argv[2]}/{a}', exist_ok=True); sf.write(f'{sys.argv[2]}/{a}/{os.path.basename(f)}', y, 16000)
