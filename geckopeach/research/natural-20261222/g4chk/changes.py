"""Twelve changes of a clean sound (README.md, X).   python3 changes.py <out root> <name>=<folder> ...   -> <out>/<name>+<change>/<id>.wav, 16 kHz
spA rmA boA: the loudspeaker and the room of ../sigchk/device.py. spB: high-pass 250 Hz 2nd order, +4 dB at 900 Hz, +6 dB at 2.4 kHz, low-pass 6.5 kHz (a cheap desk speaker). spC: high-pass 650 Hz 4th order, +7 dB at 1.6 kHz, +5 dB at 4 kHz, soft limit (a very small speaker, loud).
rmB: 0.5 s, direct sound 2 dB over the reverberation, an echo at 9 ms. rmC: 0.2 s, 9 dB, an echo at 4 ms. boX = speaker X in room X. mp3: 48 kbit/s. noi: noise at 35 dB, falling 3 dB for each octave. ph: a smooth all-pass, delays with SD 1 ms (../sigchk/allpass.py, filter 0)."""
import sys, os, glob, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve, lfilter
from scipy.interpolate import CubicSpline
fs = 16000; bt = lambda n, f, k: butter(n, f, k, fs=fs, output='sos')
def peak(x, f, g, q=1.5): A = 10 ** (g / 40); w = 2 * np.pi * f / fs; a = np.sin(w) / 2 / q; return lfilter(np.array([1 + a * A, -2 * np.cos(w), 1 - a * A]) / (1 + a / A), np.array([1 + a / A, -2 * np.cos(w), 1 - a / A]) / (1 + a / A), x)
def room(seed, T, drr, echo=None):
    rng = np.random.default_rng(seed); t = np.arange(int((T + .05) * fs)) / fs; r = rng.standard_normal(len(t)) * 10 ** (-3 * t / T); r[:40] = 0; r = sosfilt(bt(1, 5000, 'low'), r)
    if echo: r[int(echo * fs)] += 6 * np.abs(r).mean() * 3
    r *= np.sqrt(10 ** (-drr / 10) / (r ** 2).sum()); r[0] = 1; return r
RA, RB, RC = room(3, .3, 6), room(11, .5, 2, .009), room(12, .2, 9, .004); cv = lambda r: lambda x: fftconvolve(x, r)[:len(x)]; rms = lambda x: np.sqrt((x ** 2).mean())
spA = lambda x: peak(peak(sosfilt(bt(4, 400, 'high'), x), 1000, 5), 3200, 5); spB = lambda x: sosfilt(bt(2, 6500, 'low'), peak(peak(sosfilt(bt(2, 250, 'high'), x), 900, 4), 2400, 6))
def spC(x): y = peak(peak(sosfilt(bt(4, 650, 'high'), x), 1600, 7), 4000, 5); s = 4 * rms(y); return np.tanh(y / s) * s
fk = np.arange(0, 8001, 500.); d = np.random.default_rng(0).standard_normal(len(fk)); DL = CubicSpline(fk, (d - d.mean()) / d.std() / 1000).antiderivative()
def ph(x): x = np.pad(x, 160); N = len(x) + 4096; q = np.fft.rfftfreq(N, 1 / fs); return np.fft.irfft(np.fft.rfft(x, N) * np.exp(-2j * np.pi * DL(q)), N)[:len(x)]
def noi(x): n = np.random.default_rng(5).standard_normal(len(x)); F = np.fft.rfft(n); f = np.fft.rfftfreq(len(x), 1 / fs); n = np.fft.irfft(F / np.sqrt(np.maximum(f, 50)), len(x)); return x + n * rms(x) / rms(n) * 10 ** (-35 / 20)
CH = dict(spA=spA, spB=spB, spC=spC, rmA=cv(RA), rmB=cv(RB), rmC=cv(RC), boA=lambda x: cv(RA)(spA(x)), boB=lambda x: cv(RB)(spB(x)), boC=lambda x: cv(RC)(spC(x)), noi=noi, ph=ph, mp3=None)
if __name__ == '__main__':
    for a in sys.argv[2:]:
        n, p = a.split('=')
        for k, f in CH.items():
            o = f'{sys.argv[1]}/{n}+{k}'; os.makedirs(o, exist_ok=True)
            for w in sorted(glob.glob(p + '/*.wav')):
                x, q = sf.read(w); x = resample_poly(x, 1, q // fs) if q != fs else x; z = o + '/' + os.path.basename(w); wr = lambda y, z: sf.write(z, y / max(1, np.abs(y).max() / .98), fs, subtype='PCM_16')
                if f: wr(f(x), z)
                else: wr(x, z + '.wav'); [subprocess.run(['ffmpeg', '-v', 'error', '-y', *c], check=True) for c in (['-i', z + '.wav', '-b:a', '48k', z + '.mp3'], ['-i', z + '.mp3', '-ar', '16000', '-ac', '1', z])]; os.remove(z + '.mp3'); os.remove(z + '.wav')
