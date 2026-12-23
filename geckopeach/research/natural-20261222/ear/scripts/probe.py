"""probe.py <work dir>: simple changes of the envelope of our own live voices (World), 12 sentences, to see in which direction it is wrong -> <work>/norm/probe-<voice>+<change>.
con: contrast of the formants (cepstral coefficients 3 to 40 times g); warp: all formants g times higher; mid, fast: the 2-8 Hz and over-8 Hz changes of the envelope in time times g."""
import json, os, sys, zlib
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import faults as F
from norm import norm
W = sys.argv[1]; A = [s['id'] for s in json.load(open(H + '/../sentences.json'))][2::5][:12]
def con(e, g): c = np.fft.irfft(e, axis=1); w = np.ones(c.shape[1]); w[3:41] = g; w[-40:-2] = g; return np.fft.rfft(c * w, axis=1).real
def warp(e, g): k = np.arange(e.shape[1]); return np.array([np.interp(k / g, k, r) for r in e])
def mid(e, g): a, b = F.smooth(e, 250), F.smooth(e, 60); return e + (g - 1) * (b - a)
def fast(e, g): return e + (g - 1) * (e - F.smooth(e, 60))
P = [('none', lambda e: e)] + [(f'{f.__name__}{g}', lambda e, f=f, g=g: f(e, g)) for f, G in ((con, (.6, .8, 1.25, 1.5)), (warp, (.92, .96, 1.04, 1.08)), (mid, (.6, 1.4)), (fast, (.5, 1.5))) for g in G]
for v in ('man-now', 'woman-now', 'real-bdl', 'real-slt'):
    for i in A:
        f, s, a = F.an(sf.read(f'{W}/norm/{v}/{i}.wav')[0]); e = np.log(s)
        for n, fn in P:
            if v.startswith('real') and n not in ('none', 'con0.6', 'con1.5', 'warp0.92', 'warp1.08', 'mid1.4', 'mid0.6'): continue
            p = f'{W}/norm/probe-{v}+{n}/{i}.wav'; os.makedirs(os.path.dirname(p), exist_ok=True); sf.write(p, norm(F.syn(f, np.exp(fn(e)), a), 16000, zlib.crc32((n + i).encode())), 16000, 'PCM_16')
