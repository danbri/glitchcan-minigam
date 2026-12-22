"""Joins clips with 0.7 s of silence; every clip has the same RMS in its vowels.  python3 -I mix.py <root> <out.wav> <name>:<id> ..."""
import json, sys
import numpy as np, soundfile as sf
root, out, L = sys.argv[1], sys.argv[2], sys.argv[3:]
Y = []
for q in L:
    n, i = q.split(':'); x, fs = sf.read(f'{root}/{n}/{i}.wav'); P = json.load(open(f'{root}/{n}/planned.json'))[i]
    v = np.concatenate([x[int(p['t0'] * fs):int(p['t1'] * fs)] for p in P if p['p'][0] in 'AEIOU']); a, b = int(max(0, P[0]['t0'] - .05) * fs), int((P[-1]['t1'] + .12) * fs)
    y = x[a:b] / np.sqrt(np.mean(v ** 2)); k = int(.005 * fs); y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k); Y.append(y)
g = .84 / max(np.abs(y).max() for y in Y); t = 0
for q, y in zip(L, Y): print(f'{q} {t:.2f}-{t + len(y) / fs:.2f} s, peak {np.abs(y).max() * g:.2f}'); t += len(y) / fs + .7
z = np.concatenate([w for y in Y for w in (y * g, np.zeros(int(.7 * fs)))][:-1]); sf.write(out, z, fs, subtype='PCM_16'); print(f'{len(z) / fs:.1f} s, vowel RMS {20 * np.log10(g):.1f} dBFS')
