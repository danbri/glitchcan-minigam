"""Clips of the arms: one band for all (70 Hz to 7.2 kHz), -23 LUFS, mp3 128 kbit/s.   python3 clips.py <out folder> <id,id,...> <arm>=<folder of wav> ...
Writes <id>-man-<arm>.mp3 and loudness.json."""
import json, os, re, subprocess, sys, tempfile, numpy as np, soundfile as sf, librosa; from scipy.signal import butter, sosfiltfilt
out, ids, *arms = sys.argv[1:]; os.makedirs(out, exist_ok=True); BP = butter(6, [70, 7200], btype='band', fs=48000, output='sos'); js = out + '/loudness.json'; J = json.load(open(js)) if os.path.exists(js) else {}
def lufs(f): t = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', t)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', t)[-1])
for q in arms:
    n, d = q.split('=')
    for i in ids.split(','):
        x, fs = sf.read(f'{d}/{i}.wav'); x = librosa.resample(x, orig_sr=fs, target_sr=48000, res_type='soxr_hq') if fs != 48000 else x; y = sosfiltfilt(BP, x); e = np.convolve(y ** 2, np.ones(480) / 480, 'same'); k = np.flatnonzero(e > e.max() * 1e-5); y = np.r_[np.zeros(4800), y[max(0, k[0] - 960):k[-1] + 2400], np.zeros(9600)]
        with tempfile.TemporaryDirectory() as t:
            y = y / np.abs(y).max() * .5; sf.write(t + '/a.wav', y, 48000, subtype='FLOAT'); g = 10 ** ((-22.55 - lufs(t + '/a.wav')[0]) / 20); sf.write(t + '/b.wav', y * g, 48000, subtype='FLOAT'); o = f'{out}/{i}-man-{n}.mp3'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t + '/b.wav', '-ac', '1', '-b:a', '128k', o], check=True); J[os.path.basename(o)] = lufs(o)
json.dump(J, open(js, 'w'), indent=0, sort_keys=True); v = np.array(list(J.values())); print(len(J), 'clips; LUFS', v[:, 0].min(), 'to', v[:, 0].max(), '; highest peak', v[:, 1].max(), 'dB')
