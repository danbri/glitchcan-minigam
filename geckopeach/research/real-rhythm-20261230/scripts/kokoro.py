"""Kokoro says texts with the words of our front end; sound (24 kHz) and the times of our sounds.   python3 kokoro.py <texts.json> <voice> <out folder> [work folder of kok.py]
The times are those of labels.py, from which our rhythm networks learned (the steps of 25 ms of Kokoro, corrected)."""
import json, os, sys, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/kokoro'); import kok; from labels import label
T = json.load(open(sys.argv[1])); out = sys.argv[3]; os.makedirs(out, exist_ok=True)
if len(sys.argv) > 4: kok.W = sys.argv[4].rstrip('/') + '/'
K = kok.Kokoro(sys.argv[2], 1); P = kok.phrases(T)
for i, p in P.items():
    u = K.units(p); d, f, n = K.front(u); l = label(u, p, d, f, n); json.dump([dict(p=q, t0=a, t1=b) for q, a, b in zip(l['p'], l['t0'], l['t1'])], open(f'{out}/{i}.json', 'w'))
    if not os.path.exists(f'{out}/{i}.wav'): sf.write(f'{out}/{i}.wav', K.sound(u, d, f, n), 24000, 'PCM_16')
