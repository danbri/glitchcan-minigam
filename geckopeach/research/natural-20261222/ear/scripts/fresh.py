"""fresh.py <work dir>: a second set for the measure that won, made after the choice. Real speakers that no step used (ARCTIC eey, jmk, ahw; 30 sentences), new faults and new cheats."""
import io, json, os, sys, zlib
import numpy as np, pyarrow.parquet as pq, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import faults as F
from norm import norm
W = sys.argv[1]; S = [s['id'] for s in json.load(open(H + '/../sentences.json'))]; A = S[1::2]
def put(n, i, x, fs): p = f'{W}/norm/{n}/{i}.wav'; os.makedirs(os.path.dirname(p), exist_ok=True); sf.write(p, norm(x, fs, zlib.crc32((n + i).encode())), 16000, 'PCM_16')
def steps40(x, r): f, s, a = F.an(x); n = len(f); i = np.minimum((np.arange(n) // 8) * 8 + 4, n - 1); return F.syn(f, np.exp(F.smooth(np.log(s)[i], 10)), a)
def slow50(x, r): f, s, a = F.an(x); return F.syn(f, np.exp(F.smooth(np.log(s), 50)), a)
def ring(x, r): t = np.arange(len(x)) / 16000; return x * np.sin(2 * np.pi * 30 * t)                     # the dalek of television: a 30 Hz ring modulator
def metal(x, r): y = x.copy(); y[80:] += .7 * x[:-80]; return y                                             # 5 ms comb: the inside of a tube
def flat20(x, r): f, s, a = F.an(x); v = f > 0; f[v] = np.exp(np.median(np.log(f[v])) + .2 * (np.log(f[v]) - np.median(np.log(f[v])))); return F.syn(f, s, a)
def reverse(x, r): return x[::-1].copy()
def babble(x, r):
    o = np.zeros(len(x))
    for k in range(4): y = sf.read(f"{W}/norm/real-{['aew', 'lnh', 'rms', 'ljm'][k]}/{S[r.integers(60)]}.wav")[0]; o += np.resize(y, len(x))
    return x + o * np.sqrt((x ** 2).mean() / (o ** 2).mean()) * 10 ** (-6 / 20)
def rough(x, r): f, s, a = F.an(x); f = f * np.exp(.02 * r.standard_normal(len(f))); a = np.maximum(a, .3); return F.syn(f, s, a)
def eqtilt(x, r): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / 16000); return np.fft.irfft(X * (np.maximum(f, 200) / 1000) ** (-.5), len(x))
for s in ('eey', 'jmk', 'ahw'):
    for r in pq.read_table(f'{W}/pq/{s}.parquet').to_pylist():
        i = r['file'][:-4].split('-')[-1]
        if i in A: x, fs = sf.read(io.BytesIO(r['audio']['bytes'])); put('fresh-' + s, i, x, fs)
for s, L in (('real-aew', (steps40, slow50, ring, metal, flat20, reverse)), ('real-ljm', (steps40, slow50, ring, metal, flat20, reverse)), ('man-now', (reverse, babble, rough, eqtilt)), ('woman-now', (reverse, babble, rough, eqtilt))):
    for i in A[::2]:
        x = sf.read(f'{W}/norm/{s}/{i}.wav')[0]
        for f in L: put(f'fresh-{s}+{f.__name__}', i, f(x, np.random.default_rng(zlib.crc32(i.encode()))), 16000)
