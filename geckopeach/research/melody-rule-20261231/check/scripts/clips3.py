"""The six blind pairs against the key: which form of the engine is each clip, level, peak, length, time shift between a and b.   python3 clips2.py <folder of clips> <key> <folder of say.mjs>/<form>48/<noise>"""
import json, os, re, subprocess, sys, numpy as np
d, key, src, noise = sys.argv[1:]; K = json.load(open(key)); T = json.load(open(os.path.dirname(key) + '/texts-clips.json')); ids = {t: i for i, t in T.items()}
def read(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def near(x, y): n = 1 << int(np.ceil(np.log2(len(x) + len(y)))); c = np.fft.irfft(np.fft.rfft(x, n) * np.conj(np.fft.rfft(y, n)), n) / np.sqrt((x ** 2).sum() * (y ** 2).sum()); k = int(c.argmax()); return c[k], (k if k < n // 2 else k - n) / 48
for p, q in K.items():
    F = dict(zip(('until now', 'repaired'), ('both', 'cmean') if q['person'] == 'man' else ('wclear', 'wcmean'))); X = {c: read(f'{d}/{p}-{c}.mp3') for c in 'ab'}
    for c in 'ab':
        r = {n: near(X[c], read(f'{src}/{f}48/{noise}/{ids[q["text"]]}.wav')) for n, f in F.items()}; best = max(r, key=lambda n: r[n][0]); e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{d}/{p}-{c}.mp3', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
        print(p, c, 'key:', q[c], '| is:', best, '(r %.3f, other %.3f)' % (r[best][0], min(v[0] for v in r.values())), 'OK' if best == q[c] else 'WRONG', '| LUFS', re.findall(r'I:\s+(-?[\d.]+)', e)[-1], 'peak', re.findall(r'Peak:\s+(-?[\d.]+)', e)[-1], 'dB | %.2f s' % (len(X[c]) / 48000), '| tags', re.findall(r'(title|artist|comment|encoder)\s*:\s*(.*)', e)[:3])
