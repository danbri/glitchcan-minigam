"""Level of the live sound minus the Python render, dB, for each class of phone and band (same tracks, other noise).  python3 bands.py <dump.json> <live folder> <python folder>"""
import json, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly, stft
D = json.load(open(sys.argv[1])); B = [(60, 700), (700, 2000), (2000, 4000), (4000, 7600)]; C = dict(vowel='AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW', stop_voiced='B D G DX', stop_voiceless='P T K', nasal='M N NG', liquid='L R W Y', fric_voiced='V DH Z ZH JH', fric_voiceless='F TH S SH CH', h='HH', silence='_'); O = {}
def spec(p):
    x, fs = sf.read(p); x = resample_poly(x, 16000, fs) if fs != 16000 else x; f, t, Z = stft(x, 16000, nperseg=320, noverlap=240, boundary='zeros'); return f, np.abs(Z) ** 2
for i, d in D.items():
    f, a = spec(f'{sys.argv[2]}/{i}.wav'); f, b = spec(f'{sys.argv[3]}/{i}.wav'); n = min(a.shape[1], b.shape[1]); t = np.arange(n) * .005
    for p, t0, t1, _ in d['al']:
        c = next(k for k, v in C.items() if p in v.split()); parts = [('', t0, t1)] if 'stop' not in c else [(' closure', t0, t0 + (t1 - t0) * .5), (' release', t1 - (t1 - t0) * .4, t1 + .01)]
        for nm, u, v in parts:
            m = (t >= u) & (t < v)
            if m.sum() < 2: continue
            O.setdefault(c + nm, []).append([10 * np.log10((q[:, :n][(f >= lo) & (f < hi)][:, m].sum() + 1e-9)) for lo, hi in B for q in (a, b)])
print('%-26s n   ' % 'dB, live - Python' + ' '.join(f'{lo}-{hi} Hz'.rjust(14) for lo, hi in B))
for k, v in O.items(): v = np.array(v); e = v[:, ::2] - v[:, 1::2]; print('%-24s %4d ' % (k, len(v)) + ' '.join('%+6.2f +- %.2f' % q for q in zip(e.mean(0), e.std(0) / len(e) ** .5)))
