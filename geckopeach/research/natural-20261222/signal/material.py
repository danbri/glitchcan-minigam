"""Known damage of the recordings of V, in steps.  python3 material.py <data.pkl> <ids,...> <out dir>     -> <out>/<name>/<id>.wav"""
import sys, os, pickle, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../ear/scripts'); import faults as F
D = pickle.load(open(sys.argv[1], 'rb')); out = sys.argv[3]
def lift(x, k): f, s, a = F.an(x); c = np.fft.irfft(np.log(s), axis=1); n = c.shape[1]; w = np.zeros(n); w[:k] = 1; w[-k + 1:] = 1; return F.syn(f, np.exp(np.fft.rfft(c * w, axis=1).real), a)
def slow(x, ms): f, s, a = F.an(x); return F.syn(f, np.exp(F.smooth(np.log(s), ms)), a)
ring = lambda x, d: x * (1 - d + d * np.sin(2 * np.pi * 30 * np.arange(len(x)) / 16000)); R = lambda: np.random.default_rng(1)
Q = dict(rec=lambda x: x, noise40=lambda x: F._noise(x, R(), 40), noise25=lambda x: F._noise(x, R(), 25), noise15=lambda x: F._noise(x, R(), 15), world=lambda x: F.world(x, 0), freq40=lambda x: lift(x, 40), freq20=lambda x: lift(x, 20), freq10=lambda x: lift(x, 10), time40=lambda x: slow(x, 40), time80=lambda x: slow(x, 80), time160=lambda x: slow(x, 160), ring2=lambda x: ring(x, .2), ring5=lambda x: ring(x, .5), ring10=lambda x: ring(x, 1.), flat=lambda x: F.f0flat(x, 0))
for i in sys.argv[2].split(','):
    x = D[i]['x'].astype(float)
    for n, f in Q.items():
        y = f(x)[:len(x)]; os.makedirs(f'{out}/{n}', exist_ok=True); sf.write(f'{out}/{n}/{i}.wav', np.clip(y, -1, 1), 16000)
