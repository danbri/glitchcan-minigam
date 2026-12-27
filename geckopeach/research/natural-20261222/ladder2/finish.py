"""Clips for ladder.html: one band, one loudness, one length for each sentence, mono MP3 128 kbit/s, names by chance.   python3 finish.py <folder with text man3 u0 fit rec> 
Input: 48 kHz WAV of the steps 1 2 2b 3 (<step>/<id>.wav); the recording comes from the training data (16 kHz, only its level was changed there) and is only resampled.
All five clips: the same linear filter 60 Hz to 7.3 kHz, speech from 0.30 s, 0.30 s after the last sound, fades of 30 ms, equal number of samples in a sentence. Loudness: ITU-R BS.1770, one value for all 20 clips; the highest that leaves 1.5 dB under full scale. No limiter.
Writes ../../../ladder/clips/*.mp3, ../../../ladder/key.js, clips.json (levels) and <folder>/fin/<step>/<id>.wav for the judges. Names in clips.json are used again."""
import json, os, pickle, re, secrets, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import firwin, fftconvolve, resample_poly
H = os.path.dirname(os.path.abspath(__file__)); G = H + '/../../../ladder/'; W = sys.argv[1]; P = json.load(open(H + '/pick.json'))['ladder']; D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb')); T1 = json.load(open(W + '/text/step1.json')); FS = 48000
STEPS = dict(text='1', man3='2', u0='2b', fit='3', rec='4'); LP = firwin(1537, [60, 7300], pass_zero=False, fs=FS)
def level(f):
    e = subprocess.run(['ffmpeg', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]; return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', e)[1])
wav = {}
for i in P:
    a = [v[1] for v in D[i]['al'] if v[2] >= 0]; N = int((max(a[-1][3] - a[0][0], T1[i]['t1'] - T1[i]['t0']) + .6) * FS)
    for s in STEPS:
        if s == 'rec': x = resample_poly(D[i]['x'].astype(float), 3, 1)
        else: x, fs = sf.read(f'{W}/{s}/{i}.wav'); assert fs == FS and x.ndim == 1 and np.isfinite(x).all()
        t0, t1 = (T1[i]['t0'], T1[i]['t1']) if s == 'text' else (a[0][0], a[-1][3]); x = fftconvolve(x, LP, 'full')[768:-768]; b, e = int(max(t0 - .05, 0) * FS), min(len(x), int((t1 + .1) * FS)); x = x[b:e].copy(); n = int(.03 * FS); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
        y = np.zeros(N); at = int(.3 * FS) - (int(t0 * FS) - b); y[at:at + len(x)] = x[:N - at]; wav[i, s] = y; os.makedirs(f'{W}/fin/{s}', exist_ok=True); sf.write(f'{W}/fin/{s}/{i}.wav', y, FS, 'FLOAT')
L = {c: level(f'{W}/fin/{c[1]}/{c[0]}.wav') for c in wav}; goal = min(-16., *(l - 1.5 - p for l, p in L.values())); print('common loudness %.2f LUFS' % goal)
old = {(v['id'], v['step']): n for n, v in json.load(open(H + '/clips.json')).items()} if os.path.exists(H + '/clips.json') else {}; out = {}; small = firwin(1025, 500, pass_zero=False, fs=FS)
for i, s in wav:
    n = old.get((i, STEPS[s])) or ''.join(secrets.choice('bcdfghjkmnpqrstvwxz') for _ in range(6)) + '.mp3'; y = wav[i, s] * 10 ** ((goal - L[i, s][0]) / 20); sf.write(f'{W}/fin/{s}/{i}.wav', y, FS, 'FLOAT')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{W}/fin/{s}/{i}.wav', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', '-id3v2_version', '0', '-fflags', '+bitexact', '-flags:a', '+bitexact', G + 'clips/' + n], check=True); l, p = level(G + 'clips/' + n)
    sf.write(f'{W}/fin/small.wav', fftconvolve(y, small, 'same'), FS, 'FLOAT'); q = 10 * np.log10(np.mean(y[int(.27 * FS):int(.29 * FS)] ** 2) + 1e-14) - 10 * np.log10(np.mean(y ** 2)); out[n] = dict(id=i, step=STEPS[s], lufs=l, truePeakDb=p, over500Hz=round(level(f'{W}/fin/small.wav')[0], 1), before_dB=round(float(q), 1), samples=len(y), bytes=os.path.getsize(G + 'clips/' + n))
json.dump(out, open(H + '/clips.json', 'w'), indent=1); K = sorted(out, key=lambda n: (list(P).index(out[n]['id']), out[n]['step']))
open(G + 'key.js', 'w').write('// Written by research/natural-20261222/ladder2/finish.py. Do not read it before you listen: it says what each clip is.\nexport const TEXTS = ' + json.dumps([P[i]['text'] for i in P], indent=2) + '\n// file, sentence, step\nexport const CLIPS = [\n' + ''.join(f"  {{ file: '{n}', text: {list(P).index(out[n]['id'])}, step: '{out[n]['step']}' }},\n" for n in K) + ']\n')
for n in K: print(n, *out[n].values())
