"""A second, harder test sound with known formants:  python3 -I synth.py <dir with truth.json + planned.json> <outdir> [seed]
The engine has narrow, well separated formants; real men have wider ones, and F1 and F2 of /w ao/ come near each other. So: a plain source-filter voice (pulse train 85 to 140 Hz with a falling contour and jitter, two low-pass poles,
five resonators) on the engine's true tracks after a change: the spread of log F1 and F2 round their mean 1.0 to 1.5 times, all formants 0.92 to 1.1 times, bandwidths B1 50 to 150, B2 70 to 250, B3 120 to 350 Hz, F4 3300 to 3700,
white noise 35 to 55 dB under the voice. One draw for each sentence. Writes 48 kHz WAV, truth.json, planned.json, so tune.py runs on it as on the engine."""
import json, os, sys, shutil
import numpy as np, soundfile as sf
from scipy.signal import lfilter, resample_poly
d, out = sys.argv[1:3]; rng = np.random.default_rng(int(sys.argv[3]) if len(sys.argv) > 3 else 1); os.makedirs(out, exist_ok=True); tr = json.load(open(d + '/truth.json')); FS = 16000; N = {}
for i, q in tr.items():
    q = np.array(q); t = q[:, 0]; L = np.log(np.clip(q[:, 1:4], [180, 450, 1200], [1000, 2700, 3400])); m = np.log([500, 1450, 2500]); k = rng.uniform(1, 1.5); a = np.log(rng.uniform(.92, 1.1))
    L[:, :2] = m[:2] + (L[:, :2] - m[:2]) * k; L = L + a; L[:, 1] = np.maximum(L[:, 1], L[:, 0] + .3); L[:, 2] = np.maximum(L[:, 2], L[:, 1] + .12); F = np.exp(L)
    B = np.array([rng.uniform(50, 150), rng.uniform(70, 250), rng.uniform(120, 350), rng.uniform(150, 400), rng.uniform(200, 500)]); F4 = rng.uniform(3300, 3700); n = int((t[-1] + .05) * FS); H = 64; x = np.zeros(n)
    f0 = rng.uniform(100, 140) * np.exp(-np.linspace(0, .35, n)) * np.exp(.08 * np.sin(np.arange(n) / FS * rng.uniform(2, 6))); ph = np.cumsum(f0 / FS); p = np.flatnonzero(np.diff(np.floor(ph)) > 0); p = np.clip(p + np.round(rng.normal(0, .006, len(p)) * FS / f0[p]).astype(int), 0, n - 1); x[p] = 1 + rng.normal(0, .07, len(p))
    x += rng.normal(0, 1, n) * np.std(x) * 10 ** (-rng.uniform(15, 30) / 20)  # breath noise with the spectrum of the pulses
    for fc in (rng.uniform(80, 200), rng.uniform(300, 1500)): r = np.exp(-2 * np.pi * fc / FS); x = lfilter([1 - r], [1, -r], x)
    zi = np.zeros((5, 2)); y = np.zeros(n)
    for s in range(0, n, H):
        z = x[s:s + H]; u = (s + H / 2) / FS; fr = [np.interp(u, t, F[:, 0]), np.interp(u, t, F[:, 1]), np.interp(u, t, F[:, 2]), max(F4, np.interp(u, t, F[:, 2]) + 400), 4500]
        for j in range(5): r = np.exp(-np.pi * B[j] / FS); c = [1, -2 * r * np.cos(2 * np.pi * fr[j] / FS), r * r]; z, zi[j] = lfilter([sum(c)], c, z, zi=zi[j])
        y[s:s + H] = z
    y = np.diff(y, prepend=0); lim = 4 * np.percentile(np.abs(y), 98); y = np.clip(y, -lim, lim); y += rng.normal(0, 1, n) * np.std(y) * 10 ** (-rng.uniform(35, 55) / 20); y = resample_poly(y, 3, 1); sf.write(f'{out}/{i}.wav', .7 * y / np.abs(y).max(), 48000, subtype='PCM_16')
    N[i] = [[round(float(a), 4), *[round(float(v)) for v in b], float(c)] for a, b, c in zip(t, F, q[:, 4])]
json.dump(N, open(out + '/truth.json', 'w')); shutil.copy(d + '/planned.json', out + '/planned.json')
