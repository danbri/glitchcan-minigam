"""Vowel band levels of a voice against seven real men (research/men-20261222/reference.json, the same method: middle of each vowel, 16 kHz, dB re 50 Hz to 1 kHz).
  python3 -I bands.py <dir of say.mjs>        <id>.wav and info.json"""
import json, sys, os
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
D = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); FS = 16000
ref = json.load(open(H + '/../men-20261222/reference.json')); M = ref['measures']; F = np.fft.rfftfreq(1024, 1 / FS)
bp = lambda P, lo, hi: 10 * np.log10(P[(F >= lo) & (F < hi)].sum() + 1e-14); B = [1 + .5 * k for k in range(10)]; T = {}
for id, r in json.load(open(D + '/info.json')).items():
    x, fs = sf.read(f'{D}/{id}.wav'); x = resample_poly(x, 1, fs // FS)
    for p, a, b in r['phones']:
        a, b = a + .2 * (b - a), b - .2 * (b - a); a, b = int(a * FS), int(b * FS)
        if b - a < 400: c = (a + b) // 2; a, b = c - 200, c + 200
        P = [np.abs(np.fft.rfft(x[i:i + 400] * np.hanning(400), 1024)) ** 2 for i in range(max(0, a), min(b, len(x)) - 399, 80)]
        if P: P = np.mean(P, 0); T.setdefault(p, []).append([bp(P, f * 1000, f * 1000 + 500) - bp(P, 50, 1000) for f in B])
V = [v for v in 'IY IH EY EH AE AH ER AA AO OW UH UW'.split() if len(T.get(v, [])) > 4 and f'band.{v}.1.0-1.5' in M]
print('vowels', V, 'tokens', sum(len(T[v]) for v in V)); print('kHz      man 3   men: mean    lo     hi    man 3 - mean   (mean over the vowels)')
for k, f in enumerate(B):
    m = np.mean([np.median(np.array(T[v])[:, k]) for v in V]); R = np.mean([M[f'band.{v}.{f:.1f}-{f + .5:.1f}']['men'] for v in V], 0)
    print(f'{f:.1f}-{f + .5:.1f} {m:7.1f} {R.mean():9.1f} {R.min():8.1f} {R.max():6.1f} {m - R.mean():9.1f}', '' if R.min() <= m <= R.max() else '  outside')
