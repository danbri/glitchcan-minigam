"""Kokoro says texts with the words of our front end; sound (24 kHz) and the times of our sounds.   python3 kokoro.py <texts.json> <voice> <out folder> [work folder of kok.py]
A sound of Kokoro starts where its first symbol starts; the mark of stress before a vowel belongs to the vowel, a space or a mark after a word is not in a sound."""
import json, os, sys, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/kokoro'); import kok
T = json.load(open(sys.argv[1])); out = sys.argv[3]; os.makedirs(out, exist_ok=True)
if len(sys.argv) > 4: kok.W = sys.argv[4].rstrip('/') + '/'
K = kok.Kokoro(sys.argv[2], 1); P = kok.phrases(T)
for i, p in P.items():
    if os.path.exists(f'{out}/{i}.json'): continue
    u = K.units(p); d, f, n = K.front(u); y = K.sound(u, d, f, n); e = np.r_[0, np.cumsum(d)] * kok.STEP; S = [q for a in p for w in a['words'] for q in w['phones']]; t = {}
    for k, (_, kind, j) in enumerate(u):
        if kind in ('phone', 'stress'): a = t.setdefault(j, [e[k], 0]); a[1] = e[k + 1]
    sf.write(f'{out}/{i}.wav', y, 24000, 'PCM_16'); json.dump([dict(p=q[0], t0=t[j][0], t1=t[j][1]) for j, q in enumerate(S)], open(f'{out}/{i}.json', 'w'))
