"""Where are the clicks? The rule of judge.mjs (branch wip/geckospeach-ci), with the place of each: time, place inside the 10 ms step of the control (480 samples), level of the 30 ms before against the loudest 30 ms of the clip.
python3 -I clicks.py <folder of WAV files>"""
import sys, glob, os
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d
W = 192
rows = []
for p in sorted(glob.glob(sys.argv[1] + '/*.wav')):
    fs, x = wavfile.read(p); x = x / 32768; top = np.abs(x).max()
    d = np.zeros(len(x)); d[2:] = np.abs(x[2:] - 2 * x[1:-1] + x[:-2])
    e = np.sqrt(np.convolve(x * x, np.ones(1440) / 1440, 'same')).max(); i = W
    for i in np.flatnonzero(d > .03 * top):
        if i < W or i >= len(x) - W or (rows and rows[-1][0] == os.path.basename(p) and i <= rows[-1][-1] + W): continue
        if d[i] > 5 * max(d[i - W:i - 4].max(), d[i + 5:i + W].max()):
            before = np.sqrt(np.mean(x[max(0, i - 1440):i - 48] ** 2)); rows.append((os.path.basename(p), round(i / fs, 3), i % 480, round(20 * np.log10(before / e + 1e-9)), round(20 * np.log10(np.abs(x[i - 24:i + 24]).max() / top)), i))
for r in rows: print(r[:-1])
print(len(rows), 'clicks; after a quiet part (30 dB or more under the loudest):', sum(r[3] <= -30 for r in rows))
