#!/usr/bin/env python3
"""Make the envelope of files smoother or more varied by known amounts (World).   python3 faults.py <out folder> <name=file list or folder> ... -> <out>/<name>-<fault>/*.wav
copy = World alone (the control, = k 1). k0.6 ... k1.4: voiced frames, envelope = mean + k (envelope - mean), level of each frame kept. t40 t80: envelope smoothed over time (all frames, 40, 80 ms). c20 c12: cepstrum of the envelope cut there (smooth over frequency). s0.8 s1.2: k on the slow part only (about 100 ms: the habit of the phone, not the movement)."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, glob, numpy as np, soundfile as sf, pyworld as pw
from scipy.ndimage import gaussian_filter1d as G
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../ear/scripts']; from norm import norm; from vary import analyse
KS = [.6, .8, .9, 1.1, 1.2, 1.4]; FL = ['copy'] + [f'k{k}' for k in KS] + ['t40', 't80', 'c20', 'c12', 's0.8', 's1.2']
def fault(L, v, a):
    """L = log power envelope [frames, bins], v = voiced"""
    M = L.copy(); g = lambda q: q - np.log(np.exp(q).mean(1, keepdims=True)) + np.log(np.exp(L).mean(1, keepdims=True))   # level of each frame kept
    n = L - L.mean(1, keepdims=True); m = n[v].mean(0)
    if a == 'copy': return L
    if a[0] == 'k': M[v] = L.mean(1, keepdims=True)[v] + m + float(a[1:]) * (n - m)[v]
    elif a[0] == 't': M = G(L, float(a[1:]) / 5 / 2.355, axis=0)
    elif a[0] == 'c': c = np.fft.irfft(L, axis=1); k = int(a[1:]); c[:, k:-k + 1] = 0; M = np.fft.rfft(c, axis=1).real
    elif a[0] == 's':   # only the slow part (over about 100 ms) of the voiced frames: habit of the phone, not the movement
        w = v.astype(float)[:, None]; d = (n - m) * w; s = G(d, 8, axis=0) / np.maximum(G(w, 8, axis=0), .05); M[v] = L[v] + (float(a[1:]) - 1) * s[v]
    return g(M)
if __name__ == '__main__':
    O = sys.argv[1]
    for q in sys.argv[2:]:
        n, p = q.split('=')
        for f in (sorted(glob.glob(p + '/*.wav')) if os.path.isdir(p) else open(p).read().split()):
            x, fs = sf.read(f); x = norm(x, fs, 1, floor=False)[:160000].astype(np.float64); f0, t, sp = analyse(x); ap = pw.d4c(x, f0, t, 16000, fft_size=1024); L = np.log(sp + 1e-14); e = L.mean(1); v = f0 > 0
            for a in FL:
                os.makedirs(f'{O}/{n}-{a}', exist_ok=True); y = pw.synthesize(f0, np.exp(fault(L, v, a)).copy(order='C'), ap, 16000, 5); sf.write(f'{O}/{n}-{a}/{os.path.basename(f)}', np.clip(y, -.99, .99), 16000)
