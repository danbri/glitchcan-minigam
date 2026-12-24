"""Copy of ../sigchk/device.py (branch wip/geckopeach-signal-check): loudspeaker of a phone, small room, both.   python3 device.py <out root> <name>=<folder> ..."""
import sys, os, glob, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve, lfilter
fs = 16000; hp = butter(4, 400, 'high', fs=fs, output='sos')
def peak(x, f, g, q=1.5): A = 10 ** (g / 40); w = 2 * np.pi * f / fs; a = np.sin(w) / 2 / q; return lfilter(np.array([1 + a * A, -2 * np.cos(w), 1 - a * A]) / (1 + a / A), np.array([1 + a / A, -2 * np.cos(w), 1 - a / A]) / (1 + a / A), x)
rng = np.random.default_rng(3); t = np.arange(int(.35 * fs)) / fs; r = rng.standard_normal(len(t)) * 10 ** (-3 * t / .3); r[:40] = 0; r = sosfilt(butter(1, 5000, fs=fs, output='sos'), r); r *= np.sqrt(10 ** -.6 / (r ** 2).sum()); r[0] = 1
sp = lambda x: peak(peak(sosfilt(hp, x), 1000, 5), 3200, 5); rm = lambda x: fftconvolve(x, r)[:len(x)]
for a in sys.argv[2:]:
    n, p = a.split('=')
    for k, f in dict(none=lambda x: x, speaker=sp, room=rm, both=lambda x: rm(sp(x))).items():
        o = f'{sys.argv[1]}/{n}+{k}'; os.makedirs(o, exist_ok=True)
        for w in sorted(glob.glob(p + '/*.wav')): x, q = sf.read(w); x = resample_poly(x, 1, q // fs) if q != fs else x; y = f(x); sf.write(o + '/' + os.path.basename(w), y / max(1, np.abs(y).max() / .98), fs, subtype='PCM_16')
