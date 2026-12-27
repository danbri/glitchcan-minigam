"""Changes that a person does not hear or hears as colour only, on renders of say.mjs (rules S3, S4).   python3 tricks.py <root> <a> <h> <out root> [seed]
-> <out>/<net>+none|allpass|mp3|noise|eq/<id>.wav (16 kHz). eq: <h> gets the mean spectrum of <a> and the opposite (zero phase, one filter for the voice, 1/6 octave)."""
import sys, os, glob, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly
R, a, h, O = sys.argv[1:5]; s = sys.argv[5] if len(sys.argv) > 5 else '0'; X = {n: {os.path.basename(p)[:-4]: resample_poly(sf.read(p)[0], 1, 3) for p in sorted(glob.glob(f'{R}/{n}-s{s}/*.wav'))} for n in (a, h)}; N = 4096; f = np.fft.rfftfreq(N, 1 / 16000); w = np.hanning(1024)
def ltas(D):
    S = 0
    for x in D.values():
        x = x / np.sqrt(np.mean(x ** 2)); k = np.arange(0, len(x) - 1024, 256); P = np.abs(np.fft.rfft(x[k[:, None] + np.arange(1024)] * w, N)) ** 2; e = P.sum(1); S = S + P[e > np.percentile(e, 95) / 316].sum(0)
    return np.array([S[(f >= max(0, q / 2 ** (1 / 12) - 16)) & (f <= q * 2 ** (1 / 12) + 16)].mean() for q in f]) / S.sum()
L = {n: ltas(X[n]) for n in X}; G = {a: np.sqrt(L[h] / L[a]), h: np.sqrt(L[a] / L[h])}; g = 20 * np.log10(G[h]); print('filter', a, '<- subtract | ', h, 'gets, dB at Hz:', {q: round(float(g[np.argmin(abs(f - q))]), 1) for q in (125, 250, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 7000)})
rng = np.random.default_rng(5); ap = np.cumsum(np.cumsum(rng.standard_normal(200))); ph = np.interp(np.linspace(0, 1, N // 2 + 1), np.linspace(0, 1, 200), rng.standard_normal(200)); ph = np.cumsum(ph * .004 * 2 * np.pi * (f[1])); ph[0] = ph[-1] = 0   # random group delay, SD about 4 ms
def filt(x, H): return np.fft.irfft(np.fft.rfft(x, n := len(x) + 2 * N) * np.interp(np.fft.rfftfreq(n, 1 / 16000), f, H.real) if np.isrealobj(H) else np.fft.rfft(x, n := len(x) + 2 * N) * np.exp(1j * np.interp(np.fft.rfftfreq(n, 1 / 16000), f, np.unwrap(np.angle(H)))), n)[:len(x) + 400]
for n in X:
    for k in ('none', 'allpass', 'mp3', 'noise', 'eq'): os.makedirs(f'{O}/{n}+{k}', exist_ok=True)
    for i, x in X[n].items():
        w_ = lambda k, y: sf.write(f'{O}/{n}+{k}/{i}.wav', y / max(1, np.abs(y).max() / .98), 16000, subtype='PCM_16'); w_('none', x); w_('allpass', filt(np.pad(x, (400, 0)), np.exp(-1j * ph))); w_('noise', x + rng.standard_normal(len(x)) * np.sqrt(np.mean(x ** 2)) * 10 ** (-35 / 20)); w_('eq', filt(x, G[n])[:len(x)])
        p = f'{O}/{n}+mp3/{i}'; subprocess.run(f'ffmpeg -loglevel error -y -i {O}/{n}+none/{i}.wav -b:a 48k {p}.mp3 && ffmpeg -loglevel error -y -i {p}.mp3 -ar 16000 {p}.wav && rm {p}.mp3', shell=True, check=True)
print('group delay of the all-pass, ms: SD %.1f, range %.1f' % ((d := -np.diff(-ph) / (2 * np.pi * f[1]) * 1000).std(), np.ptp(d)))
