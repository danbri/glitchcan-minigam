"""The listening file: python3 clips.py <out.mp3> <id,id,...> <folder> ...   For each sentence the folders in this order; same loudness, 0.35 s between, 0.9 s after a sentence."""
import sys, os, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly
o = []
def get(p):
    x, fs = sf.read(p); x = resample_poly(x, 16000, fs) if fs != 16000 else x; e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same')); a = np.where(e > e.max() * .03)[0]; x = x[max(0, a[0] - 800):a[-1] + 1600]; e = e[a[0]:a[-1]]; x = x * .07 / np.sqrt(np.mean(e[e > e.max() * .1] ** 2)); return np.clip(x, -.98, .98)
for i in sys.argv[2].split(','):
    for d in sys.argv[3:]: o += [get(f'{d}/{i}.wav'), np.zeros(5600)]
    o.append(np.zeros(9000))
w = sys.argv[1] + '.wav'; sf.write(w, np.concatenate(o), 16000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-b:a', '96k', sys.argv[1]], check=True); os.remove(w); print(len(np.concatenate(o)) / 16000, 's')
