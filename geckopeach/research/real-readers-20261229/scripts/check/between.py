"""Hiss between the sounds: level of 10 ms frames from the first to the last sound, against the loud part of the speech, in bands; the quietest 5, 10, 20, 30 % of the frames.   python3 between.py <name>=<pattern> ..."""
import glob, sys, numpy as np, soundfile as sf; from scipy.signal import resample_poly; from math import gcd
B = [(1000, 4000), (4000, 8000), (8000, 11000)]
def one(f):
    x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; g = gcd(fs, 48000); x = resample_poly(x, 48000 // g, fs // g); n = 480; X = np.lib.stride_tricks.sliding_window_view(np.pad(x, 480), 960)[::n]; P = np.abs(np.fft.rfft(X * np.hanning(960))) ** 2; f = np.arange(481) * 50
    b = [P[:, (f >= a) & (f < z)].sum(1) for a, z in [(300, 6000), *B]]; e = b[0]; ref = np.quantile(e, .9); k = np.flatnonzero(e > ref / 1000); s = slice(k[0], k[-1] + 1); return [10 * np.log10(np.quantile(v[s], q) / ref + 1e-12) for v in b[1:] for q in (.05, .1, .2, .3)]
for a in sys.argv[1:]:
    n, p = a.split('=', 1); v = np.median([one(f) for f in sorted(glob.glob(p))], 0); print('%-14s' % n, ' | '.join('%d-%d kHz ' % (B[i][0] // 1000, B[i][1] // 1000) + ' '.join('%4.0f' % x for x in v[4 * i:4 * i + 4]) for i in range(3)))
