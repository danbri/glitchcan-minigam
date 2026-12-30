"""The teacher's sounds of say.pkl as wav, 24 kHz.   python3 teacher.py <say.pkl> <out folder>"""
import os, pickle, sys, numpy as np, soundfile as sf
D = pickle.load(open(sys.argv[1], 'rb')); os.makedirs(sys.argv[2], exist_ok=True)
for i, d in D.items(): print(i, {k: getattr(v, 'shape', v) for k, v in d.items() if k in ('x', 'fs', 'dur')}); sf.write(f'{sys.argv[2]}/{i}.wav', np.asarray(d['x'], float) / np.abs(d['x']).max() * .5, d.get('fs', 16000), subtype='FLOAT')
