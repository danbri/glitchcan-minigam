"""Targets for the self-test: the first 3.3 s of the engine's own text-to-speech renders (dump.mjs), with the planner's phone times.
  python3 mkself.py <js dir> <out dir> <id,id,...>"""
import json, sys, os
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
js, out, ids = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
T = json.load(open(js + '/tracks-A.json')); R = []
for i in ids.split(','):
    x, fs = sf.read(f'{js}/A/{i}.wav'); x = resample_poly(x, 1, 3)[:int(3.3 * 16000)]; x[-800:] *= np.linspace(1, 0, 800)
    sf.write(f'{out}/{i}.wav', x, 16000)
    R.append(dict(id=i, wav=i + '.wav', text='', phones=[dict(p=s['p'], t0=s['t0'], t1=min(3.25, s['t1'])) for s in T[i]['segments'] if s['t0'] < 3.2]))
json.dump(R, open(out + '/ref.json', 'w'))
