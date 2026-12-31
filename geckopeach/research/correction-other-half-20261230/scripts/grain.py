"""How is the grain of the sound over 1 kHz? Is it like pure chance?   python3 grain.py <ids> <root of pack.py> <name>=<folder with <noise>/<id>.wav> ...
For the bands 1 to 2.5, 2.5 to 4.5, 4.5 to 7 kHz, in voiced periods: (1) spread of the size of single points of the spectrum round the smooth cover, dB, windows of 8, 16, 32 and 64 ms (pure noise: 5.6);
(2) beat: the envelope at the pitch and at two times the pitch against its mean (0 no beat); (3) peak: fourth moment of the wave in half periods against that of noise (1 = noise, more = sharp points); (4) likeness of the wave with the wave one period before, best place within 0.4 ms."""
import sys, numpy as np, soundfile as sf; from scipy.signal import butter, sosfiltfilt, hilbert; from scipy.ndimage import uniform_filter
FS = 16000; BANDS = ((1000, 2500), (2500, 4500), (4500, 7000)); ids, root, *names = sys.argv[1:]
for a in names:
    n, d = a.split('=', 1); o = {k: [] for k in ('spread8', 'spread16', 'spread32', 'spread64', 'beat1', 'beat2', 'peak', 'like')}
    for i in ids.split(','):
        g, v = np.load(f'{root}/teacher/{i}.vo.npy'); t = g * FS; T = np.diff(t)
        import os
        for z in sorted(os.listdir(d))[:2]:
            x = sf.read(f'{d}/{z}/{i}.wav')[0]; on = np.zeros(len(x)); [on.__setitem__(slice(int(t[k]), int(t[k + 1])), 1) for k in range(len(T)) if v[k] > 0 and T[k] < 240 and v[max(0, k - 3):k + 4].min() > 0]
            r = {k: [] for k in o}
            for lo, hi in BANDS:
                for ms in (8, 16, 32, 64):
                    w = 16 * ms; h = w // 4; S = np.array([np.abs(np.fft.rfft(x[q:q + w] * np.hanning(w))) ** 2 for q in range(0, len(x) - w, h)]); f = np.arange(w // 2 + 1) * FS / w; use = np.array([on[q:q + w].min() > 0 for q in range(0, len(x) - w, h)]); df = max(3, int(round(700 / (FS / w)))); C = uniform_filter(S, (max(3, int(round(480 / h))), df)) + 1e-12; L = 10 * np.log10(S / C + 1e-4)[use][:, (f > lo) & (f < hi)]; r[f'spread{ms}'].append(L.std())
                y = sosfiltfilt(butter(4, [lo, hi], 'band', fs=FS, output='sos'), x); e = np.abs(hilbert(y)) ** 2; b1, b2, pk, lk = [], [], [], []
                for k in range(1, len(T) - 1):
                    q = int(round(t[k])); p = int(round(T[k]))
                    if on[max(0, q - p):q + 2 * p].min() < 1 or q < p + 8 or q + 2 * p > len(x): continue
                    s = e[q:q + p]; c = np.exp(-2j * np.pi * np.arange(p) / p); b1.append(abs((s * c).mean()) / s.mean()); b2.append(abs((s * c * c).mean()) / s.mean()); s2 = y[q:q + p]; pk.append((s2 ** 4).mean() / (s2 ** 2).mean() ** 2 / 3); A = y[q:q + p]; lk.append(max((A * y[q - p + m:q + m]).sum() / np.sqrt((A ** 2).sum() * (y[q - p + m:q + m] ** 2).sum() + 1e-12) for m in range(-6, 7)))
                r['beat1'].append(np.mean(b1)); r['beat2'].append(np.mean(b2)); r['peak'].append(np.mean(pk)); r['like'].append(np.mean(lk))
            [o[k].append(r[k]) for k in o]
    print(n, {k: np.mean(v, 0).round(2).tolist() for k, v in o.items()}, flush=True)
