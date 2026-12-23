"""Baselines from the recordings: rec, world (WORLD unchanged), ring (30 Hz ring modulator, the classic dalek effect), flat (constant pitch = median, through WORLD), dalek (flat, then ring).
  python3 controls.py <dir with wav> <ids.txt> <out dir>      WORLD settings: ear/scripts/faults.py (harvest 60 to 400 Hz, 5 ms)."""
import os, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/ear/scripts'); import faults as F
src, ids, out = sys.argv[1:4]
def ring(x): return x * np.sin(2 * np.pi * 30 * np.arange(len(x)) / 16000)
def flat(x): return F.f0flat(x, None)
for i in open(ids).read().split():
    x, fs = sf.read(f'{src}/{i}.wav'); assert fs == 16000
    for n, y in dict(rec=x, world=F.world(x, None), ring=ring(x), flat=flat(x), dalek=ring(flat(x))).items():
        os.makedirs(f'{out}/{n}', exist_ok=True); sf.write(f'{out}/{n}/{i}.wav', y / max(1, abs(y).max() / .95), 16000)
