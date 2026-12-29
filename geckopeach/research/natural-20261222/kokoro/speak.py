"""Kokoro's own sound for the texts (24 kHz WAV).   python3 speak.py <texts.json> <folder>"""
import json, os, sys, time, soundfile as sf, numpy as np
from kok import Kokoro, phrases
K = Kokoro(threads=2); os.makedirs(sys.argv[2], exist_ok=True); t = time.process_time(); s = 0
for i, p in phrases(json.load(open(sys.argv[1]))).items():
    f = f'{sys.argv[2]}/{i}.wav'
    if os.path.exists(f): continue
    u = K.units(p); y = K.sound(u, *K.front(u)); sf.write(f, y, 24000, 'FLOAT'); s += len(y) / 24000
print('%.0f s of speech, %.0f s of processor time' % (s, time.process_time() - t))
