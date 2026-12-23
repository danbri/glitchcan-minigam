"""The listening file: python3 clips.py <data.pkl> <network folder> <out.mp3> <id,id,...>   For each sentence: live man, planner at the recorded pitch and times, network, recording; same loudness, 0.35 s between, 0.9 s after a sentence."""
import sys, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly
G = '/home/user/wt-diff-dl/gate/base/'; o = []
def get(p):
    x, fs = sf.read(p); x = resample_poly(x, 16000, fs) if fs != 16000 else x; e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same')); a = np.where(e > e.max() * .03)[0]; x = x[max(0, a[0] - 800):a[-1] + 1600]; e = e[a[0]:a[-1]]; x = x * .07 / np.sqrt(np.mean(e[e > e.max() * .1] ** 2)); return np.clip(x, -.98, .98)
for i in sys.argv[4].split(','):
    for d in (G + 'live', G + 'planner', sys.argv[2], G + 'rec'): o += [get(f'{d}/{i}.wav'), np.zeros(5600)]
    o.append(np.zeros(9000))
sf.write('/tmp/clip.wav', np.concatenate(o), 16000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/clip.wav', '-b:a', '96k', sys.argv[3]], check=True); print(len(np.concatenate(o)) / 16000, 's')
