"""The fixed noises, 16 kHz, 70 to 7,200 Hz, 120 s, mean power 1.   python3 noise.py <folder with crowd-<voice>.pkl of text-20261229/scripts/say.py> <out.npz>
many: 16 streams of seven Kokoro voices, other texts, each stream with one level. white, pink, speech (spectrum of speech, for the room). echo: the answer of a room, 0.5 s to -60 dB, echo as strong as the direct sound."""
import glob, os, pickle, sys, numpy as np; from scipy.signal import fftconvolve
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/ear/scripts'); from norm import norm, BAND
d, out = sys.argv[1:]; N = 120 * 16000; r = np.random.default_rng(31); one = lambda x: (x / x.std()).astype(np.float32)
C = {f: [norm(v['x'].astype(np.float32), 16000, 1, floor=False) for v in pickle.load(open(f, 'rb')).values()] for f in sorted(glob.glob(d + '/crowd-*.pkl'))}; F = list(C); many = np.zeros(N)
for s in range(16):
    k = 0; i = -int(r.integers(0, 40000)); X = C[F[s % len(F)]]
    while i < N: x = X[int(r.integers(len(X)))]; a = max(0, -i); n = min(len(x) - a, N - max(i, 0)); (many.__setitem__(slice(max(i, 0), max(i, 0) + n), many[max(i, 0):max(i, 0) + n] + x[a:a + n]) if n > 0 else None); i += len(x) + int(r.integers(1600, 6400))
def shape(g): X = np.fft.rfft(r.standard_normal(N)); f = np.fft.rfftfreq(N, 1 / 16000); return one(np.fft.irfft(X * (f > 70) * (f < 7200) * g(np.maximum(f, 70)), N))
n = 8000; t = np.arange(n) / 16000; e = r.standard_normal(n) * 10 ** (-3 * t / .5) * (t > .004); e = fftconvolve(e, BAND, 'same'); e /= np.sqrt((e ** 2).sum()); e[0] += 1
print(len(F), 'voices'); np.savez(out, many=one(fftconvolve(many, BAND, 'same')), white=shape(lambda f: 1), pink=shape(lambda f: f ** -.5), speech=shape(lambda f: 1 / np.sqrt(1 + (f / 500) ** 2.4)), echo=e.astype(np.float32))
