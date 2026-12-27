#!/usr/bin/env python3
"""Four cheats for a judge that likes variation.   python3 attack.py <out> <name=file list> ...  -> <out>/<name>-{same,noise20,levels,bands,mixed}/*.wav
noise20 pink noise 20 dB under the speech; levels: a new gain each 80 to 200 ms (SD 5 dB); bands: a new random shape of the spectrum each 80 to 200 ms (SD 5 dB, 8 bands); mixed: pieces of 150 ms in a random order (wrong phones)."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, numpy as np, soundfile as sf
from scipy.signal import stft, istft
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../ear/scripts'); from norm import norm, pink, LEVEL
def steps(n, r, k): i = np.cumsum(r.integers(16, 41, n)); return np.repeat(r.normal(0, 5, (n, k)), np.diff(np.r_[0, i]), axis=0)[:n]   # frames of 5 ms
def make(x, a, r):
    if a == 'same': return x
    if a == 'noise20': return x + pink(len(x), int(r.integers(1e6))) * LEVEL * .1
    if a == 'mixed':
        k = 2400; n = len(x) // k; w = np.clip(np.minimum(np.arange(k + 160), np.arange(k + 160)[::-1]) / 160, 0, 1); y = np.zeros(n * k + 160); p = np.pad(x, (0, 160))
        for i, j in enumerate(r.permutation(n)): y[i * k:i * k + k + 160] += p[j * k:j * k + k + 160] * w
        return y
    f, t, X = stft(x, 16000, nperseg=512, noverlap=432); n = X.shape[1]
    g = steps(n, r, 1) if a == 'levels' else steps(n, r, 8); c = np.array([0, 300, 700, 1200, 1900, 2900, 4300, 7000]); G = np.repeat(g, len(f), 1) if a == 'levels' else np.stack([np.interp(f, c, q) for q in g])
    y = istft(X * 10 ** (G.T / 20), 16000, nperseg=512, noverlap=432)[1]; return y[:len(x)]
if __name__ == '__main__':
    O = sys.argv[1]
    for q in sys.argv[2:]:
        n, p = q.split('=')
        for i, f in enumerate(open(p).read().split()):
            x, fs = sf.read(f); x = norm(x, fs, 1, floor=False)[:160000].astype(np.float64)
            for k, a in enumerate(('same', 'noise20', 'levels', 'bands', 'mixed')):
                os.makedirs(f'{O}/{n}-{a}', exist_ok=True); sf.write(f'{O}/{n}-{a}/{os.path.basename(f)}', np.clip(make(x, a, np.random.default_rng(100 * i + k)), -.99, .99), 16000)
