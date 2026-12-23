"""Listening files. python3 clips.py <ref dir> <fit dir> <out dir> id,id [name cond,cond]     Each version has the same RMS level; 0.35 s of silence between them, 0.9 s between sentences."""
import os, subprocess, sys
import numpy as np, soundfile as sf
ref, fit, out, ids = sys.argv[1:5]; os.makedirs(out, exist_ok=True)
def make(name, conds, ids):
    y = []
    for i in ids:
        for c in conds:
            x, _ = sf.read(f'{ref}/{i}.wav' if c == 'real' else f'{fit}/{c}/{i}.wav'); x = x * .07 / np.sqrt((x ** 2).mean()); y += [x, np.zeros(5600)]
        y.append(np.zeros(8800))
    y = np.concatenate(y); y *= min(1, .95 / abs(y).max()); sf.write(out + '/_c.wav', y, 16000)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', out + '/_c.wav', '-b:a', '96k', f'{out}/{name}.mp3'], check=True); os.remove(out + '/_c.wav'); print(name, '%.1f s' % (len(y) / 16000), conds)
ids = ids.split(',')
if len(sys.argv) > 6: make(sys.argv[5], sys.argv[6].split(','), ids)
else:
    make('real-a-b-c-d', ['real', 'a', 'b', 'c', 'd'], ids)
    make('live-fitted-real', ['B', 'td-a', 'real'], ids)
