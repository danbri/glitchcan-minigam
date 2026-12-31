"""Puts the four sentences p1a to p1d of a form together, 0.5 s between them, and links the others.   python3 join.py <out> <name>=<folder of wavs> ...   -> <out>/<name>/1/<id>.wav, for clips.py"""
import glob, os, sys, numpy as np, soundfile as sf
out, *N = sys.argv[1:]
for a in N:
    n, d = a.split('=', 1); o = f'{out}/{n}/1'; os.makedirs(o, exist_ok=True)
    for f in glob.glob(d + '/[kv]*.wav'): sf.write(o + '/' + os.path.basename(f), sf.read(f)[0], 16000, subtype='FLOAT')
    sf.write(o + '/p1.wav', np.concatenate([np.r_[sf.read(f'{d}/p1{c}.wav')[0], np.zeros(8000)] for c in 'abcd'])[:-8000], 16000, subtype='FLOAT')
