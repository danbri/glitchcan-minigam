"""One listening file from several WAV files: same loudness, short silences.  python3 clips.py <out.mp3> <gap s> <wav> ...      '/' as a name = a longer silence"""
import sys, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly
o = []; fs = 48000
for p in sys.argv[3:]:
    if p == '/': o.append(np.zeros(int(.7 * fs))); continue
    x, f = sf.read(p); x = resample_poly(x, fs // f, 1) if f != fs else x; e = np.sqrt(np.convolve(x ** 2, np.ones(4800) / 4800, 'same')); x = x * .08 / np.sqrt((x[e > e.max() * .1] ** 2).mean()); i = np.flatnonzero(np.abs(x) > .004); o += [np.clip(x[max(0, i[0] - 2000):i[-1] + 4000], -.98, .98), np.zeros(int(float(sys.argv[2]) * fs))]
y = np.concatenate(o); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(fs), '-ac', '1', '-i', '-', '-b:a', '96k', sys.argv[1]], input=y.astype(np.float32).tobytes(), check=True); print(sys.argv[1], '%.1f s' % (len(y) / fs))
