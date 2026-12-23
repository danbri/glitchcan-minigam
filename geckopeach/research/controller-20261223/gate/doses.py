"""How small a fault does the gate see? Weaker forms of the two controls, on T20: ring50, ring25 (30 Hz ring modulator mixed with the clean voice, 50 % and 25 %), range50, range25 (pitch movement round the median, 50 % and 25 % in semitones, through WORLD).
  python3 doses.py <dir with wav> <ids.txt> <out dir>"""
import os, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/ear/scripts'); import faults as F
src, ids, out = sys.argv[1:4]
def ring(x, d): return x * (1 - d + d * np.sin(2 * np.pi * 30 * np.arange(len(x)) / 16000))
def rng(x, k): f, s, a = F.an(x); v = f > 0; m = np.median(f[v]); f[v] = m * (f[v] / m) ** k; return F.syn(f, s, a)
for i in open(ids).read().split():
    x, fs = sf.read(f'{src}/{i}.wav')
    for n, y in dict(rec=x, ring50=ring(x, .5), ring25=ring(x, .25), range50=rng(x, .5), range25=rng(x, .25)).items(): os.makedirs(f'{out}/{n}', exist_ok=True); sf.write(f'{out}/{n}/{i}.wav', y / max(1, abs(y).max() / .95), 16000)
