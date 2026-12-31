"""Kokoro's sounds of a file of text-20261229/scripts/say.py as wav folders, one for each noise.   python3 teacher.py <say.pkl> <out folder> <noises 5,6,7,8> [ids of a texts.json]"""
import json, os, pickle, sys, numpy as np, soundfile as sf
f, out, N, *T = sys.argv[1:]; D = pickle.load(open(f, 'rb')); I = [i for i in (json.load(open(T[0])) if T else D) if i in D]
for s in N.split(','):
    os.makedirs(f'{out}/{s}', exist_ok=True)
    for i in I: sf.write(f'{out}/{s}/{i}.wav', D[i]['x'].astype(np.float32), 16000, subtype='FLOAT')
print(out, len(I))
