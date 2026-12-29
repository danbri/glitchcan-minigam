"""Loudness (LUFS, ffmpeg), largest sample and clicks (rule of ../../glassvoice-20261229/scripts/clicks.py) of the files of render.mjs.   python3 loud.py <folder> <out.json>"""
import collections, glob, json, os, re, subprocess, sys
import numpy as np, soundfile as sf
def clicks(x, W=192):
    top = np.abs(x).max(); d = np.zeros(len(x)); d[2:] = np.abs(x[2:] - 2 * x[1:-1] + x[:-2]); last = -W; n = 0
    for i in np.flatnonzero(d > .03 * top):
        if W <= i < len(x) - W and i > last + W and d[i] > 5 * max(d[i - W:i - 4].max(), d[i + 5:i + W].max()): n += 1; last = i
    return n
O = collections.defaultdict(lambda: dict(lufs=[], peak=0., clicks=0))
for f in sorted(glob.glob(sys.argv[1] + '/wav/*.wav')):
    o = O[os.path.basename(f).split('-')[0]]; x = sf.read(f)[0]; e = subprocess.run(['ffmpeg', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]; l = float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1])
    if l > -60: o['lufs'].append(l)  # ffmpeg says -70 for a sound under 0.4 s
    o['peak'] = max(o['peak'], float(np.abs(x).max())); o['clicks'] += clicks(x)
O = {k: dict(texts=len(o['lufs']), lufs=round(float(np.mean(o['lufs'])), 2), spread=round(float(np.std(o['lufs'])), 2), peak=round(o['peak'], 3), clicks=o['clicks']) for k, o in O.items()}
for k, o in O.items(): print(k, o)
json.dump(O, open(sys.argv[2], 'w'), indent=1)
