#!/usr/bin/env python3
"""More (or less) variation of the envelope WITHOUT World in the sound: a filter that moves with the frames, gain = (k - 1) x (envelope - mean of the file), voiced frames, level of each frame kept.   python3 expand.py <out> <file list> <k> ..."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, numpy as np, soundfile as sf; from scipy.signal import stft, istft; from scipy.ndimage import gaussian_filter1d as G
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../ear/scripts']; from norm import norm; from vary import analyse
O, L, *KS = sys.argv[1:]
for f in open(L).read().split():
    x, fs = sf.read(f); x = norm(x, fs, 1, floor=False)[:160000].astype(np.float64); f0, t, sp = analyse(x); E = np.log(sp + 1e-14); v = f0 > 0; n = E - E.mean(1, keepdims=True); d = np.where(v[:, None], n - n[v].mean(0), 0); d = G(d, 1, axis=0); X = stft(x, 16000, nperseg=640, noverlap=560, nfft=1024)[2]; m = min(X.shape[1], len(d)); P = np.abs(X[:, :m].T) ** 2 + 1e-14
    for k in KS:
        g = np.exp((float(k) - 1) * d[:m]); g *= P.sum(1, keepdims=True) / (g * P).sum(1, keepdims=True); Y = X.copy(); Y[:, :m] *= np.sqrt(g).T; y = istft(Y, 16000, nperseg=640, noverlap=560, nfft=1024)[1][:len(x)]; q = f'{O}/ours-{"copy" if k == "1" else "k" + k}'; os.makedirs(q, exist_ok=True); sf.write(f'{q}/{os.path.basename(f)}', np.clip(y, -.99, .99), 16000)
