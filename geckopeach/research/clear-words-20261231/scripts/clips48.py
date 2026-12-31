"""Clips with the whole band at 48 kHz, -23 LUFS, mp3 128 kbit/s, no added noise.   python3 clips48.py <out folder> <id,id,...> <name>=<folder of wavs, 24 or 48 kHz> ...   ->  <out>/<id>-<name>.mp3 and loudness.json"""
import json, os, re, subprocess, sys, tempfile, numpy as np, soundfile as sf; from scipy.signal import resample_poly
out, ids, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True); L = {}
def lufs(f): t = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', t)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', t)[-1])
for a in names:
    n, d = a.split('=', 1)
    for i in ids.split(','):
        x, fs = sf.read(f'{d}/{i}.wav'); x = resample_poly(x, 48000 // fs, 1) if fs < 48000 else x.copy(); on = np.flatnonzero(np.abs(x) > .01 * np.abs(x).max()); x = x[max(0, on[0] - 2400):on[-1] + 7200].copy()
        q = np.linspace(0, 1, 480); x[:480] *= q; x[-480:] *= q[::-1]; y = np.r_[np.zeros(4800), x, np.zeros(9600)]; y *= .3 / np.abs(y).max(); f = f'{i}-{n}.mp3'; g = 0.
        with tempfile.TemporaryDirectory() as t:
            for _ in range(3): # the loudness of the mp3 itself
                sf.write(t + '/b.wav', y * 10 ** (g / 20), 48000, subtype='FLOAT'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t + '/b.wav', '-ac', '1', '-b:a', '128k', f'{out}/{f}'], check=True); L[f] = lufs(f'{out}/{f}'); g += -23 - L[f][0]
json.dump(L, open(out + '/loudness.json', 'w'), indent=0, sort_keys=True); v = np.array(list(L.values())); print(len(L), 'clips; LUFS', v[:, 0].min(), 'to', v[:, 0].max(), '; highest peak', v[:, 1].max(), 'dB')
