"""New noises for the count of words, 16 kHz, 70 to 7,200 Hz, 120 s, mean power 1.   python3 noise.py <folder with crowd-<voice>.pkl of text-20261229/scripts/say.py> <out.npz>
crowd: 12 streams of the Kokoro voices without af_heart and am_michael. shape: steady noise with the mean spectrum of these voices. beat: the same, up and down four times a second (one-sided, 100 %). white."""
import glob, os, pickle, sys, numpy as np; from scipy.signal import fftconvolve
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../natural-20261222/ear/scripts'); from norm import norm, BAND
d, out = sys.argv[1:]; N = 120 * 16000; r = np.random.default_rng(90210); one = lambda x: (x / np.sqrt((x ** 2).mean())).astype(np.float32); F = [f for f in sorted(glob.glob(d + '/crowd-*.pkl')) if 'heart' not in f and 'michael' not in f]
X = [[norm(v['x'].astype(np.float32), 16000, 1, floor=False) for v in pickle.load(open(f, 'rb')).values()] for f in F]; many = np.zeros(N)
for s in range(12):
    i = -int(r.integers(0, 30000)); Y = X[s % len(X)]
    while i < N:
        x = Y[int(r.integers(len(Y)))]; a = max(0, -i); n = min(len(x) - a, N - max(i, 0))
        if n > 0: many[max(i, 0):max(i, 0) + n] += x[a:a + n]
        i += len(x) + int(r.integers(800, 4800))
P = np.mean([np.abs(np.fft.rfft(many[k:k + 1024] * np.hanning(1024))) ** 2 for k in range(0, N - 1024, 512)], 0) ** .5; f = np.fft.rfftfreq(N, 1 / 16000)
noise = lambda g: fftconvolve(np.fft.irfft(np.fft.rfft(r.standard_normal(N)) * g, N), BAND, 'same'); shape = noise(np.interp(f, np.fft.rfftfreq(1024, 1 / 16000), P)); t = np.arange(N) / 16000
np.savez(out, crowd=one(fftconvolve(many, BAND, 'same')), shape=one(shape), beat=one(shape * (.5 + .5 * np.sin(2 * np.pi * 4 * t))), white=one(noise(1.))); print([os.path.basename(x)[6:-4] for x in F])
