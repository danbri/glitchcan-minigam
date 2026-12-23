"""frechet.py <work dir>: Frechet distance (mean and covariance of the frames, PCA space of 96) of each system to the real speakers; a real speaker against the other six. One number for a system, none for a clip."""
import os, sys
import numpy as np
from scipy.linalg import sqrtm
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import evalear as V
def st(X): X = X.astype(np.float64); return X.mean(0), np.cov(X.T)
def fd(a, b): return float(((a[0] - b[0]) ** 2).sum() + np.trace(a[1] + b[1] - 2 * sqrtm(a[1] @ b[1]).real))
N = ['real-' + s for s in V.SP] + ['real-libri', 'kokoro-am_michael', 'kokoro-am_fenrir', 'kokoro-af_bella', 'kokoro-af_heart', 'kitten-m', 'kitten-f', 'man-now', 'man-before', 'woman-now', 'man-first', 'espeak-m', 'espeak-f']
print('| system | layer 3 | layer 6 | layer 9 |\n|---|---|---|---|')
for n in N: print(f'| {n} | ' + ' | '.join('%.1f' % fd(st(V.F[n]['fr'][j]), st(np.concatenate([V.F['real-' + s]['fr'][j] for s in V.SP if 'real-' + s != n]))) for j in (1, 2, 3)) + ' |')
