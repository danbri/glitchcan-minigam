"""Clips: 70 Hz to 7.2 kHz, -23 LUFS, mp3 128 kbit/s, no added noise.   python3 clips.py <out folder> <id,id,...> <name>=<folder of apply.py>[/noise] ...   ->  <out>/<id>-<name>.mp3"""
import json, os, re, subprocess, sys, tempfile, numpy as np, soundfile as sf; from scipy.signal import resample_poly, butter, sosfiltfilt
out, ids, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True); js = out + '/loudness.json'; L = json.load(open(js)) if os.path.exists(js) else {}; B = butter(4, [70, 7200], 'band', fs=16000, output='sos')
def lufs(f): t = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', t)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', t)[-1])
for a in names:
    n, d = a.split('=', 1)
    for i in ids.split(','):
        x = sosfiltfilt(B, sf.read(f'{d}/{sorted(os.listdir(d))[0]}/{i}.wav')[0]); q = np.linspace(0, 1, 160); x[:160] *= q; x[-160:] *= q[::-1]; y = np.r_[np.zeros(4800), resample_poly(x, 3, 1), np.zeros(9600)]; y = y / np.abs(y).max() * .5; f = f'{i}-{n}.mp3'
        with tempfile.TemporaryDirectory() as t: sf.write(t + '/a.wav', y, 48000, subtype='FLOAT'); sf.write(t + '/b.wav', y * 10 ** ((-22.55 - lufs(t + '/a.wav')[0]) / 20), 48000, subtype='FLOAT'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t + '/b.wav', '-ac', '1', '-b:a', '128k', f'{out}/{f}'], check=True); L[f] = lufs(f'{out}/{f}')
json.dump(L, open(js, 'w'), indent=0, sort_keys=True); v = np.array(list(L.values())); print(len(L), 'clips; LUFS', v[:, 0].min(), 'to', v[:, 0].max(), '; highest peak', v[:, 1].max())
