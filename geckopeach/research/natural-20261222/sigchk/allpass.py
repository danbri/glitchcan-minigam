"""Smooth all-pass filters on folders (README.md section 4).   python3 allpass.py <out root> <name>=<folder> ...   -> <out>/<name>+ap<SD in ms * 10>-<filter>/<id>.wav, 16 kHz"""
import sys, os, glob, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from scipy.interpolate import CubicSpline
fk = np.arange(0, 8001, 500.)
for sd in (0, .5, 1.):
    for v in range(3 if sd else 1):
        d = np.random.default_rng(v).standard_normal(len(fk)); d = CubicSpline(fk, (d - d.mean()) / d.std() * sd / 1000); D = d.antiderivative()
        for a in sys.argv[2:]:
            n, p = a.split('='); o = f'{sys.argv[1]}/{n}+ap{int(sd * 10)}-{v}'; os.makedirs(o, exist_ok=True)
            for f in sorted(glob.glob(p + '/*.wav')): x, fs = sf.read(f); x = resample_poly(x, 1, fs // 16000) if fs != 16000 else x; x = np.pad(x, 160); N = len(x) + 4096; q = np.fft.rfftfreq(N, 1 / 16000); y = np.fft.irfft(np.fft.rfft(x, N) * np.exp(-2j * np.pi * D(q)), N)[:len(x)]; sf.write(o + '/' + os.path.basename(f), y / max(1, np.abs(y).max() / .98), 16000, subtype='PCM_16')
