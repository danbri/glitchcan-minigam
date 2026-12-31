"""Other noises for the count of words, 16 kHz, 70 to 7,200 Hz, 120 s, mean power 1.   python3 noise4.py <folder with one folder of flac for each fresh reader> <out.npz>
people: 12 streams of real readers of LibriTTS test.clean. pink: power falls as 1/f. The sound is only measured, never published."""
import glob, os, sys, numpy as np, soundfile as sf; from scipy.signal import fftconvolve
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../natural-20261222/ear/scripts'); from norm import norm, BAND
d, out = sys.argv[1:]; N = 120 * 16000; r = np.random.default_rng(31415); one = lambda x: (x / np.sqrt((x ** 2).mean())).astype(np.float32); X = [[norm(sf.read(f)[0].astype(np.float32), 16000, 1, floor=False) for f in sorted(glob.glob(s + '/*.flac'))[:12]] for s in sorted(glob.glob(d + '/*'))]; many = np.zeros(N)
for s, Y in enumerate([X[k] for k in r.permutation(len(X))[:12]]):
    i = -int(r.integers(0, 30000))
    while i < N:
        x = Y[int(r.integers(len(Y)))]; a = max(0, -i); n = min(len(x) - a, N - max(i, 0))
        if n > 0: many[max(i, 0):max(i, 0) + n] += x[a:a + n]
        i += len(x) + int(r.integers(800, 4800))
f = np.fft.rfftfreq(N, 1 / 16000); pink = np.fft.irfft(np.fft.rfft(r.standard_normal(N)) / np.sqrt(np.maximum(f, 50)), N); np.savez(out, people=one(fftconvolve(many, BAND, 'same')), pink=one(fftconvolve(pink, BAND, 'same'))); print(len(X), 'readers')
