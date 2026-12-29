"""Irregular over regular in finer bands, by loudness: is the rest noise (rises with frequency), period (rises with its square) or strength and shape (flat)?   python3 sub.py name=glob ..."""
import glob, sys
import numpy as np, soundfile as sf, scipy.signal as ss, parselmouth
from multiprocessing import Pool
from regular import ncc, U, FS
Q = [(60, 200), (200, 400), (400, 700), (700, 1000), (1000, 1500), (1500, 2200), (2200, 3200), (3200, 4500), (4500, 7000)]; S = [ss.butter(3, b, 'band', fs=U, output='sos') for b in Q]; LO = ss.butter(4, (100, 1000), 'band', fs=U, output='sos'); MA = ss.butter(4, (80, 1500), 'band', fs=U, output='sos'); BIN = [(-4, 9), (-8, -4), (-12, -8), (-16, -12)]
def one(f):
    x = sf.read(f)[0]; x = x / np.abs(x).max(); X = ss.resample_poly(x, 4, 1); B = [ss.sosfiltfilt(s, X) for s in S]; L0 = ss.sosfiltfilt(LO, X); e = np.convolve(ss.sosfiltfilt(MA, X) ** 2, np.ones(1600) / 1600, 'same'); p = parselmouth.Sound(x, FS).to_pitch_ac(.005, 60., voicing_threshold=.4, octave_cost=.02, pitch_ceiling=260.); tp, fp = p.xs(), p.selected_array['frequency']; o = []; W = 1600; act = e > e.max() * 1e-3; mx = np.percentile(e[::320][act[::320]], 95)
    for t, f0 in zip(tp, fp):
        i = int(t * U)
        if not f0 or i - W - 1.2 * U / f0 < 0 or i + W > len(X): continue
        l = 10 * np.log10(e[i] / mx); L = np.arange(int(U / f0 * .88), int(U / f0 * 1.12) + 2); c, _ = ncc(L0, i, W, L); P = L[c.argmax()]; r = []
        for j, b in enumerate(B): a, z = b[i - W // 2:i + W // 2], b[i - W // 2 - P:i + W // 2 - P]; h = ncc(b, i, W, np.arange(P - 5, P + 6))[0].max(); r += [h, 10 * np.log10((a @ a) / W + 1e-12)]
        o.append([l, *r])
    return o
if __name__ == '__main__':
    with Pool(3) as p:
        R = {}
        for a in sys.argv[1:]: n, g = a.split('=', 1); R[n] = np.array(sum(p.map(one, sorted(glob.glob(g))), []))
    print('irregular over regular, dB' + ' ' * 6 + ''.join('%7d' % b[0] for b in Q))
    for lo, hi in BIN:
        for n, r in R.items(): m = r[(r[:, 0] >= lo) & (r[:, 0] < hi)]; print('%4d %4d %-14s' % (lo, hi, n) + ' ' * 8 + ''.join('%7.1f' % (10 * np.log10(1 / np.clip(np.median(m[:, 1 + 2 * j]), .02, .9999) - 1)) for j in range(len(Q))))
