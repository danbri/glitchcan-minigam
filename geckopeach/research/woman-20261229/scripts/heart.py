"""A voice of Kokoro says texts, only as a reference for the measures: sound (48 kHz) and the times of our sounds, in the form of say.mjs.
  python3 heart.py <texts.json { id: text }> <folder> [voice af_heart]  -> <folder>/<id>.wav and <id>.json [{ p, t0, t1 }], <id>-pitch.json (Hz each 12.5 ms, 0 = no voice)"""
import json, os, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/kokoro'); import kok; from labels import label
T = {i: t[0] if isinstance(t, list) else t for i, t in json.load(open(sys.argv[1])).items()}; out = sys.argv[2]; K = kok.Kokoro(sys.argv[3] if len(sys.argv) > 3 else 'af_heart', threads=2); os.makedirs(out, exist_ok=True)
for i, p in kok.phrases(T).items():
    u = K.units(p); d, f, n = K.front(u); y = K.sound(u, d, f, n); L = label(u, p, d, f, n); sf.write(f'{out}/{i}.wav', resample_poly(y, 2, 1).astype(np.float32), 48000, subtype='FLOAT')
    json.dump([dict(p=a, t0=b, t1=c) for a, b, c in zip(L['p'], L['t0'], L['t1'])], open(f'{out}/{i}.json', 'w')); json.dump(L['hz'], open(f'{out}/{i}-pitch.json', 'w'))
print(len(T), 'texts')
