"""The clips of a one-minute listening test: one way for all.   python3 finish.py <folder with src/A1.wav .. F2.wav> [name of the test: real (default) or which] [folder of the record, if it is not ../<name>] [upper limit of the band for all clips, Hz]
Reads ../<name>/pick.json {id: {text, ...}}, id = kind and number; writes ../../../<name>/clips/*.mp3, ../../../<name>/key.js, ../<name>/clips.json. A missing source is left out with a message.
Speech from the first to the last 10 ms that are less than 35 dB under the loud parts, with 0.05 s before and 0.12 s after it from the source; 0.30 s of silence at both ends; fades 30 ms (10 ms where the source has no room).
Filter: 60 Hz high-pass; A and B of real.html and all clips of which.html also the 7.3 kHz low-pass of ../ladder2/finish.py. Loudness -18 LUFS (ITU-R BS.1770) with one limiter for all: 3 ms look-ahead, 80 ms release, -2 dBFS. MP3 128 kbit/s mono 48 kHz, no tags. Names in clips.json are used again."""
import json, os, re, secrets, subprocess, sys
import numpy as np, soundfile as sf
from math import gcd
from scipy.ndimage import minimum_filter1d
from scipy.signal import firwin, fftconvolve, resample_poly
N = sys.argv[2] if len(sys.argv) > 2 else 'real'; D = os.path.dirname(os.path.abspath(__file__)); H = os.path.abspath(sys.argv[3]) if len(sys.argv) > 3 else D + '/../' + N; TOPHZ = float(sys.argv[4]) if len(sys.argv) > 4 else 0; G = D + f'/../../../{N}/'; W = sys.argv[1]; C = json.load(open(H + '/pick.json')); FS = 48000; GOAL, TOP = -18., 10 ** (-2 / 20)
def level(f):
    e = subprocess.run(['ffmpeg', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]; return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', e)[1])
def limit(x):
    n = int(.003 * FS); p = np.maximum(np.abs(resample_poly(x, 4, 1)).reshape(-1, 4).max(1), np.abs(x)); g = minimum_filter1d(np.minimum(1, TOP / np.maximum(p, 1e-9)), 2 * n + 1); o = np.empty_like(g); s = 1.; k = 1 - np.exp(-1 / (.08 * FS))
    for i, v in enumerate(g): s = v if v < s else s + (v - s) * k; o[i] = s
    return x * np.convolve(np.r_[np.ones(n) * o[0], o, np.ones(n) * o[-1]], np.ones(2 * n + 1) / (2 * n + 1), 'valid'), float(-20 * np.log10(o.min()))
os.makedirs(W + '/fin', exist_ok=True); os.makedirs(G + 'clips', exist_ok=True); old = {v['id']: n for n, v in json.load(open(H + '/clips.json')).items()} if os.path.exists(H + '/clips.json') else {}; out = {}
for id, c in C.items():
    if not os.path.exists(f'{W}/src/{id}.wav'): print('NO SOURCE', id); continue
    x, fs = sf.read(f'{W}/src/{id}.wav'); assert x.ndim == 1 and np.isfinite(x).all(); k = gcd(fs, FS); x = resample_poly(x, FS // k, fs // k)
    f = firwin(1537, [60, TOPHZ] if TOPHZ else [60, 7300] if N == 'which' or id[0] in 'AB' else 60, pass_zero=False, fs=FS); x = fftconvolve(x, f, 'full')[768:-768]
    m = 480; e = np.array([10 * np.log10(np.mean(x[i:i + m] ** 2) + 1e-14) for i in range(0, len(x) - m, m)]); on = np.where(e > np.percentile(e, 90) - 35)[0]; t0, t1 = on[0] * m, (on[-1] + 1) * m
    b, z = max(0, t0 - int(.05 * FS)), min(len(x), t1 + int(.12 * FS)); y = x[b:z].copy()
    for room, side in ((t0 - b, 0), (z - t1, 1)):
        n = int((.03 if room >= .03 * FS else .01) * FS); r = np.linspace(0, 1, n)
        if side: y[-n:] *= r[::-1]
        else: y[:n] *= r
    y = np.r_[np.zeros(int(.3 * FS)), y, np.zeros(int(.3 * FS))]; g = 1.; w = f'{W}/fin/{id}.wav'
    for _ in range(6):
        v, cut = limit(y * g); sf.write(w, v, FS, 'FLOAT'); l = level(w)[0]
        if abs(l - GOAL) < .06: break
        g *= 10 ** ((GOAL - l) / 20)
    n = old.get(id) or ''.join(secrets.choice('bcdfghjkmnpqrstvwxz') for _ in range(6)) + '.mp3'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', '-id3v2_version', '0', '-fflags', '+bitexact', '-flags:a', '+bitexact', G + 'clips/' + n], check=True); l, p = level(G + 'clips/' + n)
    out[n] = dict(id=id, lufs=l, truePeakDb=p, limiter_dB=round(cut, 1), speech=round((t1 - t0) / FS, 2), seconds=round(len(y) / FS, 2), room=[round((t0 - b) / FS, 3), round((z - t1) / FS, 3)]); print(n, *out[n].values(), c['text'], flush=True)
json.dump(out, open(H + '/clips.json', 'w'), indent=1); by = {v['id']: n for n, v in out.items()}
open(G + 'key.js', 'w').write('// Written by research/natural-20261222/real/finish.py' + (f' ({N})' if N != 'real' else '') + '. Do not read it before you listen: it says what each clip is.\n// file, kind, text\nexport const CLIPS = [\n' + ''.join(f"  {{ file: '{by[i]}', kind: '{i[:-1]}', text: {json.dumps(C[i]['text'])} }},\n" for i in C if i in by) + ']\n')
