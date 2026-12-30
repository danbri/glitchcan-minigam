"""New faults of a correction.   python3 faults.py true <root of make.mjs> <now folder> <name>=<folder/noise> ...     and   python3 faults.py text <folder of persons.mjs> <person,person,...>
true (16 kHz, closings known): tones = narrow lines (10 dB over what is 45 to 125 Hz beside them, window 64 ms) that stay on one frequency for 60 ms or more and are over 0.2 of the pitch away from its multiples, for each second; sign = likeness with `now` under 1 kHz (1 = same sign, -1 = opposite), skew of the wave under 1 kHz; roughness = spread of the level from one pulse to the next, dB.
text (48 kHz): jumps = steps of 12 dB in 1 ms over 7 kHz, for each second; level of the bands over 5 kHz against the whole, dB; tones over 7 kHz (no pitch known: 100 ms or more)."""
import glob, json, os, sys, numpy as np, soundfile as sf; from scipy.signal import firwin, fftconvolve
def lines(x, fs, lo, hi, long, g=None):
    n = int(.064 * fs) // 2 * 2; h = fs // 100; F = np.lib.stride_tricks.sliding_window_view(np.pad(x, n // 2), n)[::h] * np.hanning(n); L = 20 * np.log10(np.abs(np.fft.rfft(F, axis=1)) + 1e-7); df = fs / n; k = np.arange(int(lo / df), int(hi / df)); side = np.median(np.stack([L[:, k + s] for s in (-8, -7, -6, -5, -4, -3, 3, 4, 5, 6, 7, 8)]), 0); top = L[:, k]; ok = (top - side > 10) & (top >= L[:, k - 1]) & (top >= L[:, k + 1]) & (top > L.max() - 60)
    if g is not None:
        T = np.interp(np.arange(len(L)) * .01, g[:-1], np.diff(g)); near = np.array([np.min(np.abs(g - t)) for t in np.arange(len(L)) * .01]) < .02; q = k[None] * df * T[:, None]; ok &= (np.abs(q - np.round(q)) > .2) | ~near[:, None]
    c = 0
    w = ok | np.roll(ok, 1, 1) | np.roll(ok, -1, 1); w[1:-1] |= w[:-2] & w[2:]; used = np.zeros(len(w), bool)
    for j in range(1, w.shape[1] - 1):
        r = 0
        for t, v in enumerate(np.r_[w[:, j], False]):
            if v: r += 1
            else:
                if r * h / fs >= long and not used[t - r:t].any() and ok[t - r:t, j - 1:j + 2].any(1).mean() > .7: c += 1; used[t - r:t] = True
                r = 0
    return c / (len(x) / fs)
LOW = firwin(401, 1000, fs=16000)
def jumps(x, fs, f):
    y = fftconvolve(x, firwin(401, f, pass_zero=False, fs=fs), 'same'); m = fs // 1000; e = 10 * np.log10((y[:len(y) // m * m].reshape(-1, m) ** 2).mean(1) + 1e-11); k = np.arange(12, len(e) - 12); side = np.max([e[k + s] for s in (-10, -8, -6, -4, 4, 6, 8, 10)], 0); return np.sum((e[k] - side > 12) & (e[k] > 10 * np.log10((x ** 2).mean()) - 40)) / (len(x) / fs)
if sys.argv[1] == 'true':
    root, now, *N = sys.argv[2:]; print('name | tones each second | sign | skew | roughness dB')
    for a in N:
        n, d = a.split('=', 1); o = []
        for f in sorted(glob.glob(d + '/*.wav')):
            i = os.path.basename(f)[:-4]; x = sf.read(f)[0]; y = sf.read(f'{now}/{i}.wav')[0]; m = min(len(x), len(y)); g = np.array(json.load(open(f'{root}/true/{i}.json'))['times']); a1, b1 = (fftconvolve(z[:m], LOW, 'same') for z in (x, y)); p = (g * 16000).astype(int); p = p[(p > 200) & (p < m - 300)]; e = 10 * np.log10(np.array([np.mean(x[u:v] ** 2) for u, v in zip(p[:-1], p[1:])]) + 1e-9); q = (np.diff(p) < 250) & (e > e.max() - 25); r = np.abs(e[1:-1] - .5 * (e[:-2] + e[2:]))[q[1:-1]]; o.append([lines(x, 16000, 1000, 7000, .06, g), (a1 * b1).sum() / np.sqrt((a1 ** 2).sum() * (b1 ** 2).sum()), (a1 ** 3).mean() / (a1 ** 2).mean() ** 1.5, r.mean()])
        print(n, *np.mean(o, 0).round(3), flush=True)
else:
    print('person | jumps each second | tones over 7 kHz | level 5 to 7.3, 7.3 to 10, 10 to 14 kHz, dB')
    for p in sys.argv[3].split(','):
        o = []
        for f in sorted(glob.glob(f'{sys.argv[2]}/{p}48/*.wav')):
            x = sf.read(f)[0]; P = np.abs(np.fft.rfft(x)) ** 2; h = np.fft.rfftfreq(len(x), 1 / 48000); o.append([jumps(x, 48000, 7000), lines(x, 48000, 7000, 16000, .1), *(10 * np.log10(P[(h > a) & (h < b)].sum() / P.sum()) for a, b in ((5000, 7300), (7300, 10000), (10000, 14000)))])
        print(p, *np.mean(o, 0).round(3), flush=True)
