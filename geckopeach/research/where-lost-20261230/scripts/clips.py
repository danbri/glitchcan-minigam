"""Clips of each step, one band (to 11 kHz), -23 LUFS, mp3 128 kbit/s.   python3 clips.py <work folder> <out folder> <woman|man> [name=folder of wav ...]
Without names: teacher + the steps of steps.mjs. p1 is said sentence by sentence (p1a to p1d) with 0.45 s between them, for the teacher too."""
import json, os, re, subprocess, sys, tempfile, numpy as np, soundfile as sf, librosa; from scipy.signal import butter, sosfiltfilt
W, out, who, *names = sys.argv[1:]; STEPS = ['teacher', 'heard', 'even', 'picture', 'times', 'melody', 'folds', 'person']; V = dict(woman='af_heart', man='am_michael').get(who)
F = [q.split('=', 1) for q in names] or [(f'{k}{s}', f'{W}/say/{V}' if s == 'teacher' else f'{W}/s-{who}/{s}') for k, s in enumerate(STEPS)]; os.makedirs(out, exist_ok=True); LP = butter(8, 11000, fs=48000, output='sos'); js = out + '/loudness.json'; J = json.load(open(js)) if os.path.exists(js) else {}
def lufs(f): t = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', t)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', t)[-1])
def read(f):
    x, fs = sf.read(f); x = librosa.resample(x, orig_sr=fs, target_sr=48000, res_type='soxr_hq') if fs != 48000 else x; e = np.convolve(x ** 2, np.ones(480) / 480, 'same'); k = np.flatnonzero(e > e.max() * 1e-5); return x[max(0, k[0] - 960):k[-1] + 2400]
for n, d in F:
    for c in ('k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'p1'):
        X = [read(f'{d}/{i}.wav' if os.path.exists(f'{d}/{i}.wav') else f'{d}/{i}.flac') for i in ([c] if c != 'p1' else ['p1a', 'p1b', 'p1c', 'p1d'])]; y = np.concatenate([v for x in X for v in (x, np.zeros(int(.38 * 48000)))][:-1]); y = sosfiltfilt(LP, y); y = np.r_[np.zeros(4800), y, np.zeros(9600)]
        with tempfile.TemporaryDirectory() as t:
            y = y / np.abs(y).max() * .5; sf.write(t + '/a.wav', y, 48000, subtype='FLOAT'); g = 10 ** ((-22.55 - lufs(t + '/a.wav')[0]) / 20); sf.write(t + '/b.wav', y * g, 48000, subtype='FLOAT'); o = f'{out}/{c}-{who}-{n}.mp3'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t + '/b.wav', '-ac', '1', '-b:a', '128k', o], check=True); J[os.path.basename(o)] = lufs(o)
json.dump(J, open(js, 'w'), indent=0); v = np.array(list(J.values())); print(len(J), 'clips; LUFS', v[:, 0].min(), v[:, 0].max(), 'highest peak', v[:, 1].max())
