"""One band, one loudness, one limiter, one length of silence for all clips.   python3 finish.py <texts.json> <work folder of four.py> [a b c d e]     writes clips/<id>-<kind>.mp3, clips/clips.json, and <work>/fin/<kind>/<id>.wav for the recognisers.
Band 60 Hz to 11 kHz (Kokoro ends at 12 kHz), -18 LUFS (ITU-R BS.1770), limiter with 5 ms look-ahead and 60 ms release to -2 dB, 0.30 s silence before and after, fades 20 ms, MP3 mono 128 kbit/s without tags."""
import json, os, re, subprocess, sys, numpy as np, soundfile as sf
from scipy.signal import firwin, fftconvolve, resample_poly
from scipy.ndimage import minimum_filter1d, uniform_filter1d
H = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(sys.argv[1])); W = os.path.abspath(sys.argv[2]) + '/'; KK = sys.argv[3:] or list('abcd'); FS = 48000; BP = firwin(1537, [60, 11000], pass_zero=False, fs=FS); os.makedirs(H + '/clips', exist_ok=True)
def level(f): e = subprocess.run(['ffmpeg', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]; return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', e)[1])
def limit(x, top=10 ** (-2 / 20)):
    n = int(.005 * FS); g = np.minimum(1, top / np.maximum(np.abs(x), 1e-9)); g = minimum_filter1d(g, 2 * n + 1); r = np.exp(-1 / (.06 * FS)); q = np.empty_like(g); s = 1.
    for i, v in enumerate(g): s = v if v < s else 1 - (1 - s) * r if 1 - (1 - s) * r < v else v; q[i] = s
    q = uniform_filter1d(q, n); return x * q, -20 * np.log10(q.min())
f = H + '/clips/clips.json'; O = json.load(open(f)) if os.path.exists(f) else {}
for s in KK:
    os.makedirs(f'{W}fin/{s}', exist_ok=True)
    for i in T:
        x, fs = sf.read(f'{W}{s}/{i}.wav'); assert np.isfinite(x).all(); x = resample_poly(x, 2, 1) if fs == 24000 else x; x = fftconvolve(x, BP, 'full')[768:-768]; e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')); on = np.where(e > e.max() * 10 ** (-45 / 20))[0]; a, b = max(0, on[0] - 960), min(len(x), on[-1] + 2400); y = x[a:b].copy(); n = 960; y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n); z = np.zeros(int(.3 * FS)); y = np.r_[z, y, z]; w = f'{W}fin/{s}/{i}.wav'; g = 0
        for _ in range(4):
            q, r = limit(y * 10 ** (g / 20)); sf.write(w, q, FS, 'FLOAT'); l, p = level(w); g += -18 - l
            if abs(-18 - l) < .05: break
        m = f'{H}/clips/{i}-{s}.mp3'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', '-id3v2_version', '0', '-fflags', '+bitexact', '-flags:a', '+bitexact', m], check=True); l, p = level(m); O[f'{i}-{s}'] = dict(text=T[i], lufs=l, truePeakDb=p, limiter_dB=round(float(r), 1), seconds=round(len(q) / FS, 2)); print(i, s, *list(O[f'{i}-{s}'].values())[1:], flush=True)
json.dump(dict(sorted(O.items())), open(f, 'w'), indent=1)
