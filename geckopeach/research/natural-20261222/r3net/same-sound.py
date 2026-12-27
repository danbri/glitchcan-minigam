"""Page engine against Python for the same tracks: band levels.  python3 same-sound.py <folder A> <folder B>   mean and spread of the difference (dB) in 6 bands, active frames; and round the releases"""
import sys, glob, os, numpy as np, soundfile as sf
from scipy.signal import resample_poly, stft
def g(p): x, fs = sf.read(p); return resample_poly(x, 16000, fs) if fs != 16000 else x
D = []
for f in sorted(glob.glob(sys.argv[1] + '/*.wav')):
    x, y = g(f), g(sys.argv[2] + '/' + os.path.basename(f)); n = min(len(x), len(y)); best = max(range(0, 120, 4), key=lambda s: np.dot(x[:n - 200], y[s:n - 200 + s]) if s else np.dot(x[:n - 200], y[:n - 200])); y = y[best:]; n = min(len(x), len(y)); F, t, X = stft(x[:n], 16000, nperseg=256, noverlap=176); Y = stft(y[:n], 16000, nperseg=256, noverlap=176)[2]
    e = [10 * np.log10(np.stack([(abs(Z[(F >= a) & (F < b)]) ** 2).sum(0) for a, b in ((0, 500), (500, 1500), (1500, 2500), (2500, 4000), (4000, 6000), (6000, 7800))]) + 1e-9) for Z in (X, Y)]; m = e[0].max(0) > e[0].max() - 45; D.append((e[1] - e[0])[:, m])
    if f.endswith('0118.wav'): print('delay of B, samples at 16 kHz:', best)
D = np.concatenate(D, 1); print('frames', D.shape[1], 'mean', D.mean(1).round(1), 'median |difference|', np.median(abs(D), 1).round(1))
