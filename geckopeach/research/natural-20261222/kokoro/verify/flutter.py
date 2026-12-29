"""Quick level changes of man 3: by the measure of the record (am of direct.py) and by one without its correction for the pitch; and which setting makes them.   python3 flutter.py
Second measure: power over exactly one period, dB, 15 to 45 Hz, inside voiced runs of 250 ms or more, nothing added for the smoothing by the period."""
import glob, json, os, subprocess, sys; os.environ.setdefault('OMP_NUM_THREADS', '1'); H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../controller-20261223/measure2')
import numpy as np, soundfile as sf, direct as D
from scipy.signal import butter, sosfiltfilt, resample_poly, firwin, fftconvolve
W = '/home/user/wt-diff-dl/kokoro/'; S = '/home/user/wt-diff-dl/r3spk/'; T = json.load(open(H + '/../texts50.json')); I = list(T)[:24]; LP = firwin(301, 7300, fs=16000); SO = butter(2, [15, 45], 'bandpass', fs=1000, output='sos'); O = W + 'verify/set/'
def load(f): x, fs = sf.read(f); x = fftconvolve(resample_poly(x, *{24000: (2, 3), 48000: (1, 3), 16000: (1, 1)}[fs]), LP, 'same'); return x / np.sqrt(np.mean(x ** 2)) * .05
def second(x):
    x = D.prep(x, 16000); t, f = D.f0(x); C = np.r_[0, np.cumsum(x ** 2)]; k = np.arange(len(C)); top = np.percentile(D.db(np.convolve(x ** 2, np.ones(400) / 400, 'same')[::80]), 95); s = n = 0
    for a, b in D.runs(t, f, .25):
        ts = np.arange(t[a] + .01, t[b - 1] - .01, .001); P = 1 / np.interp(ts, t[a:b], f[a:b]); A, B = (np.clip((ts + q * P / 2) * 16000, 0, len(x)) for q in (-1, 1)); L = D.db((np.interp(B, k, C) - np.interp(A, k, C)) / (B - A)); y = sosfiltfilt(SO, L)[30:-30]; ok = L[30:-30] > top - 20; s += (y[ok] ** 2).sum(); n += ok.sum()
    return s, n
os.makedirs(O, exist_ok=True); json.dump({i: T[i] for i in I}, open(O + 't.json', 'w')); K = {}
for r in ('1', '1.3'):
    for p in ('1', '0.8', '1.3'):
        if (r, p) == ('1.3', '1.3'): continue
        d = f'{O}r{r}p{p}'; os.path.exists(d + '/info.json') or subprocess.run(['nice', 'node', H + '/../../join/say.mjs', H + '/../../../../data/net-man3.bin', O + 't.json', d, 'rate=' + r, 'pitch=' + p], check=True, capture_output=True); K[f'man 3 rate {r} pitch {p}'] = lambda i, d=d: f'{d}/{i}.wav'
K.update({'Kokoro': lambda i: W + f'k50/{i}.wav', 'bdl': lambda i: f'{S}bdl/wav/bdl-{i}.wav', 'rms': lambda i: f'{S}rms/wav/rms-{i}.wav', 'man 3 of the record': lambda i: W + f'm50/{i}.wav'})
for n, f in K.items():
    X = [load(f(i)) for i in I]; R = [D.clip(x, 16000) for x in X]; m = D.measure(R); q = np.array([second(x) for x in X]); B = np.random.default_rng(0).integers(len(q), size=(300, len(q))); g = lambda q: np.sqrt(q[:, 0].sum() / q[:, 1].sum()); print('%-26s middle %5.1f Hz | record: am %.2f dB, jitter %.2f %%, regular over irregular 0.7-2.5 kHz %.1f dB | second measure 15-45 Hz: %.2f (%.2f) dB' % (n, D.pitch(R), m['am'], m['jitter'], m['reg2'], g(q), np.std([g(q[b]) for b in B])), flush=True)
