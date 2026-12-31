"""Bands at 48 kHz against each other, and the highest sample.   python3 bands.py <folder of say.mjs> <new=old,...> [folder of the old ones]   dB; 0 = the same."""
import glob, sys, numpy as np, soundfile as sf; from scipy.signal import welch
d, pairs, *o = sys.argv[1:]; o = o[0] if o else d; E = [100, 1000, 2500, 5000, 7300, 9000, 11000, 14000]
def one(g):
    P = 0; top = 0; F = sorted(glob.glob(g)); assert F, g
    for f in F: x, fs = sf.read(f); assert np.isfinite(x).all(); top = max(top, np.abs(x).max()); q, p = welch(x, fs, nperseg=2048); P = P + p
    return np.array([10 * np.log10(P[(q >= a) & (q < b)].sum()) for a, b in zip(E, E[1:])]), top, len(F)
for p in pairs.split(','): a, b = p.split('='); (x, t, n), (y, u, m) = one(f'{d}/{a}48/1/*.wav'), one(f'{o}/{b}48/1/*.wav'); print(f'{a} - {b}, {n} and {m} files, bands from', E, *('%+.2f' % v for v in x - y), '| highest %.2f, %.2f' % (t, u))
