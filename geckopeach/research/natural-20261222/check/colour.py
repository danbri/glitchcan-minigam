"""Is the gain of man 2 only the colour of the ARCTIC microphone? The live man gets one fixed filter so that his long-term spectrum (texts C, speech frames) is that of man 2.  python3 colour.py <man dir> <man2 dir> <out dir>"""
import sys, os, glob, numpy as np, soundfile as sf
from scipy.signal import firwin2, fftconvolve
a, b, o = sys.argv[1:4]; os.makedirs(o, exist_ok=True); N = 2048
def ltas(d):
    P = 0; n = 0
    for p in sorted(glob.glob(d + '/*.wav')):
        x, fs = sf.read(p); F = np.lib.stride_tricks.sliding_window_view(x, N)[::N // 4] * np.hanning(N); q = np.abs(np.fft.rfft(F, axis=1)) ** 2; e = q.sum(1); q = q[e > e.max() * 10 ** -3]; P = P + q.sum(0); n += len(q)
    return P / n, fs
A, fs = ltas(a); B, _ = ltas(b); f = np.fft.rfftfreq(N, 1 / fs); g = np.log(B / A) / 2
w = np.array([np.mean(g[(f >= max(0, c - max(60, c * .12))) & (f <= c + max(60, c * .12))]) for c in f]); w = np.clip(w - np.mean(w[(f > 100) & (f < 1000)]), -2.5, 2.5); w[f > 8000] = w[np.argmin(abs(f - 8000))]
h = firwin2(2049, f, np.exp(w), fs=fs)
for p in glob.glob(a + '/*.wav'): x, _ = sf.read(p); y = fftconvolve(x, h)[1024:1024 + len(x)]; sf.write(o + '/' + os.path.basename(p), y * np.sqrt(np.mean(x ** 2) / np.mean(y ** 2)), fs, subtype='PCM_16')
print('filter, dB at 125 .. 8000 Hz:', [(c, round(8.69 * float(w[np.argmin(abs(f - c))]), 1)) for c in (125, 250, 500, 1000, 2000, 3000, 4000, 6000, 7500)])
