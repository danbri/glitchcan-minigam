"""The speech of Kokoro am_michael as wav files, from the sound data of the pulse study.   python3 kokoro.py <x.pkl { id: { x: 16 kHz } }> <folder>"""
import os, pickle, sys, numpy as np, soundfile as sf
os.makedirs(sys.argv[2], exist_ok=True)
for i, d in pickle.load(open(sys.argv[1], 'rb')).items(): sf.write(f'{sys.argv[2]}/{i}.wav', np.asarray(d['x'], np.float32), 16000)
