"""Overlap-add render of a fit against the time-domain render of the same fit (td_render.mjs). python3 td_compare.py <fit.wav> <td.f32> <eq.npy> <out.wav>"""
import sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly, firwin2, lfilter
import measure as D
y, _ = sf.read(sys.argv[1]); z = np.fromfile(sys.argv[2], np.float32); eq = np.load(sys.argv[3])
z = resample_poly(z, 1, 3)
f = np.linspace(0, 1, 257); h = firwin2(255, f, eq, window='hann'); z = np.convolve(z, h)[127:127 + len(y)]
sf.write(sys.argv[4], np.clip(z, -1, 1), 16000)
X, Z = D.lm(y), D.lm(z); fl = X.max() - 60; X, Z = np.maximum(X, fl), np.maximum(Z, fl); d = Z - X
v = X.max(1) > X.max() - 25
print(sys.argv[1][-24:], 'level offset %.2f dB; distance after it: loud frames %.2f dB, all %.2f dB' % (np.median(d[v]), np.sqrt(((d[v] - np.median(d[v])) ** 2).mean(1)).mean(), np.sqrt(((d - np.median(d[v])) ** 2).mean(1)).mean()))
