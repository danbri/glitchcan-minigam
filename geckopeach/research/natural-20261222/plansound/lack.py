"""What does the best fit of the engine still lack against the recording, and is it audible on a phone loudspeaker?   python3 lack.py > lack.txt
For docs/geckospeach-plan-sound-20261224.md. No training. Eight sentences of bdl: 4 of V, 4 of T20 (all used before; nothing is chosen with them). No person listens, no judge (`ear`) is used.
Sounds: fit B of ../ladder2 (all controls fitted to the recording) from the page's code and from the training copy; u0 (network, recorded times); man 3 (network, recorded times).

RULES, written 2026-12-24 19:44 UTC, before any number:
Two distances to the recording, both behind the phone loudspeaker filter of ../sigchk/device.py, in 32 ERB bands from 300 Hz to 7.3 kHz, only cells less than 40 dB under the loudest one:
 slow = mean difference of the level in windows of 20 ms, dB (colour and its movement);
 fast = mean difference of the band envelopes inside 20 ms, after a low-pass of 150 Hz (about what an ear can follow), each divided by its local mean (roughness, beat of the pulse, clicks).
 floor = the recording against itself with other noise (irregular part of the next period; random phase where there is no voice). "Gap" = distance of the fit minus floor.
Exchange: one part of the fit is replaced by the same part of the recording. Share = part of the gap that goes away.
 P1 change from period to period and breath (irregular part), P2 phase of the harmonics, P3 size of the harmonics (voiced frames), P4 the 25 ms on each side of a border of two phones, P5 all sound without voice.
 A part is a CANDIDATE if its share is 25 % or more in slow or fast, and 7 of 8 sentences go down. P4 must also have more than its share of the time.
Meaning: P1 or P2 candidate -> pulse and noise of the engine (option a) have something to repair that can be heard. P4 -> faster controls (a). P3 -> the size of the spectrum in voiced sound: tube, equaliser or control.
 Page minus training copy 25 % or more of the gap -> repair the copy before any training.
 No candidate among P1, P2, P4 -> a richer pulse or noise is not the first work.
Smoothness: SD over time of the band levels, slow (under 4 Hz) and quick (4 to 25 Hz) movement, ours over the recording. Network under 0.85 and fit 0.95 or more -> the engine can move, the training goal makes it flat (option b). Fit also under 0.85 -> the engine or its controls are flat (option a).
Forecast [inferred]: P3 largest, P2 and P1 under 25 % in slow, one of them over 25 % in fast; page against copy under 25 %; quick movement: network 0.8, fit 0.95.
Limits: the ear model is simple; it finds what can be heard, not what sounds like a robot."""
import sys, os, pickle, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, sosfiltfilt, hilbert, lfilter
W = '/home/user/wt-diff-dl/ladder2/'; D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb')); FS = 16000
V = ['bdl-b0126', 'bdl-b0143', 'bdl-b0146', 'bdl-b0147']; T = ['bdl-b0017', 'bdl-b0019', 'bdl-b0048', 'bdl-b0070']
P = lambda k, i: {'page': W + (f'fit-B/js/{i}.wav' if i in V else f'ladfit-B/js/{i}.wav'), 'copy': W + (f'fit-B/{i}.wav' if i in V else f'ladfit-B/{i}.wav'), 'u0': W + (f'dev/u0/{i}.wav' if i in V else f'lad/u0/{i}.wav'), 'man3': W + (f'dev/man3/{i}.wav' if i in V else f'lad/man3/{i}.wav')}[k]
hp = butter(4, 400, 'high', fs=FS, output='sos'); lp = butter(6, 7300, fs=FS, output='sos')
def peak(x, f, g, q=1.5): A = 10 ** (g / 40); w = 2 * np.pi * f / FS; a = np.sin(w) / 2 / q; return lfilter(np.array([1 + a * A, -2 * np.cos(w), 1 - a * A]) / (1 + a / A), np.array([1 + a / A, -2 * np.cos(w), 1 - a / A]) / (1 + a / A), x)
phone = lambda x: peak(peak(sosfilt(hp, x), 1000, 5), 3200, 5)
erb = lambda f: 21.4 * np.log10(1 + .00437 * f); inv = lambda e: (10 ** (e / 21.4) - 1) / .00437; E_ = np.linspace(erb(300), erb(7300), 33)
SOS = [butter(2, (inv(a), min(inv(b), 7900)), 'band', fs=FS, output='sos') for a, b in zip(E_[:-1], E_[1:])]; l150 = butter(1, 150, fs=FS, output='sos'); H20 = np.hanning(322)[1:-1]; H20 /= H20.sum()
def bands(x): x = phone(x); return np.abs(hilbert(np.stack([sosfiltfilt(s, x) for s in SOS]), axis=1)) ** 2
def feat(x): e = bands(x); s = np.stack([np.convolve(b, H20, 'same') for b in e]) + 1e-12; f = sosfilt(l150, np.sqrt(e), axis=1); return 10 * np.log10(s), f / np.sqrt(s)
def dist(a, b): m = np.maximum(a[0], b[0]); m = (m > max(a[0].max(), b[0].max()) - 40)[:, ::20]; return np.abs(a[0] - b[0])[:, ::20][m].mean(), np.abs(a[1] - b[1])[:, ::20][m].mean()
def split(x, g, v):
    """x -> regular part, irregular part (method of ../r3net/irrswap.py)"""
    X = resample_poly(x, 4, 1); ax = np.arange(len(X)) / 64000; r = np.zeros(len(x))
    for k in range(3, len(g) - 3):
        if not (v[k - 2:k + 4].all() and np.abs(np.diff(np.log(np.diff(g[k - 2:k + 4])))).max() < .1): continue
        a, b = int(np.ceil(g[k - 1] * FS)), int(np.floor(g[k + 1] * FS)); t = np.arange(a, b + 1) / FS
        if b + 1 >= len(x): continue
        tau = t - g[k]; w = np.where(tau < 0, .5 + .5 * np.cos(np.pi * tau / (g[k] - g[k - 1])), .5 + .5 * np.cos(np.pi * tau / (g[k + 1] - g[k]))); m = sum(q * np.interp(g[k + j] + tau, ax, X) for j, q in zip(range(-2, 3), (1, 4, 6, 4, 1))) / 16; r[a:b + 1] += w * (np.interp(t, ax, X) - m)
    return x - r, r
def voiced(x, y, g, v, mag, ph):
    """base x; each voiced frame (two periods) gets the size of one sound and the phase of one sound (method of ../r3net/phaseswap.py)"""
    o = np.zeros(len(x) + 2048); w0 = np.zeros(len(x) + 2048)
    for k in range(1, len(g) - 1):
        a, b, c = int(np.ceil(g[k - 1] * FS)), int(np.floor(g[k + 1] * FS)), int(round(g[k] * FS)); t = np.arange(a, b + 1) / FS - g[k]
        if not v[k - 1:k + 2].all() or b - a > 1000 or b + 1 >= len(x): continue
        w = np.where(t < 0, .5 + .5 * np.cos(np.pi * t / (g[k] - g[k - 1])), .5 + .5 * np.cos(np.pi * t / (g[k + 1] - g[k]))); f = lambda s: np.fft.rfft(np.roll(np.pad(s[a:b + 1] * w, (0, 1024 - (b + 1 - a))), a - c)); S = dict(x=f(x), y=f(y)); z = np.roll(np.fft.irfft(np.abs(S[mag]) * np.exp(1j * np.angle(S[ph]))), 512); s = c - 512; i0, i1 = max(0, s), min(len(o), s + 1024); o[i0:i1] += z[i0 - s:i1 - s]; w0[a:b + 1] += w
    w0 = np.clip(w0[:len(x)], 0, 1); return x * (1 - w0) + o[:len(x)], w0
def mask(n, ts, r): m = np.zeros(n); [m.__setitem__(slice(max(0, int((t - r) * FS)), int((t + r) * FS)), 1.) for t in ts]; return np.convolve(m, np.hanning(82)[1:-1] / np.hanning(82).sum(), 'same')
def load(p, x):
    y, fs = sf.read(p); y = resample_poly(y, 1, fs // FS) if fs != FS else y; n = len(x); y = sosfiltfilt(lp, np.pad(y, (0, max(0, n - len(y) + 400)))); a = np.convolve(x ** 2, np.ones(400), 'same'); m = a > a.max() * .003
    k = max(range(-40, 161, 4), key=lambda k: np.dot(sosfiltfilt(hp, np.roll(y, -k)[:n]), sosfiltfilt(hp, x))); y = np.roll(y, -k)[:n]; return y * np.sqrt((x[m] ** 2).sum() / (y[m] ** 2).sum()), k
def move(e, lo, hi): s = butter(2, (lo, hi) if lo else hi, 'band' if lo else 'low', fs=800, output='sos'); return sosfiltfilt(s, e, axis=1)
if __name__ == '__main__':
    R, M, rng = {}, {}, np.random.default_rng(0); add = lambda k, v: R.setdefault(k, []).append(v); share = []
    for i in V + T:
        d = D[i]; x = sosfiltfilt(lp, d['x'].astype(float)); n = len(x); q = np.load(W + ('fit-B/' if i in V else 'ladfit-B/') + i + '.npz')['gci']; g = q[:len(d['gci'])]; v = d['vo'][:len(g)] > 0; fx = feat(x); y, kd = load(P('page', i), x); c, kc = load(P('copy', i), x); xr, xi = split(x, d['gci'], v); yr, yi = split(y, g, v)
        _, w0 = voiced(x, x, d['gci'], v, 'x', 'x'); Z = np.fft.rfft(np.stack([x[a:a + 320] * np.sin(np.pi * (np.arange(320) + .5) / 320) for a in range(0, n - 320, 160)])); Z = np.abs(Z) * np.exp(2j * np.pi * rng.random(Z.shape)); u = np.zeros(n); [u.__setitem__(slice(a, a + 320), u[a:a + 320] + z * np.sin(np.pi * (np.arange(320) + .5) / 320)) for a, z in zip(range(0, n - 320, 160), np.fft.irfft(Z))]
        fl = (xr + np.roll(xi, int(np.median(np.diff(d['gci'])) * FS))) * w0 + u * (1 - w0); bo = mask(n, [a[1][0] for a in d['al']][1:], .025); share.append((bo.mean(), 1 - w0.mean()))
        S = {'floor': fl, 'fit, page': y, 'fit, training copy': c, 'network u0': load(P('u0', i), x)[0], 'network man 3': load(P('man3', i), x)[0], 'P1 irregular part': yr + xi, 'P2 phase': voiced(y, x, g, v, 'x', 'y')[0], 'P3 size': voiced(y, x, g, v, 'y', 'x')[0], 'P4 borders': y * (1 - bo) + x * bo, 'P5 no voice': y * w0 + x * (1 - w0), 'cut and added only': voiced(y, y, g, v, 'x', 'x')[0]}
        for k, s in S.items(): add(k, dist(feat(s), fx))
        for k, s in {'rec': x, 'fit, page': y, 'fit, training copy': c, 'network u0': S['network u0'], 'network man 3': S['network man 3']}.items():
            e = feat(s)[0][:, ::20]; e = np.maximum(e, e.max() - 40); m = np.convolve(w0[::20], np.ones(9) / 9, 'same')[:e.shape[1]] > .9; e = e - e.mean(1, keepdims=True); M.setdefault(k, []).append([move(e, 0, 4)[:, m].std(1).mean(), move(e, 4, 25)[:, m].std(1).mean()])
        print(i, 'delay of page and copy, samples', kd, kc, flush=True)
    R = {k: np.array(v) for k, v in R.items()}; a, b = R['fit, page'], R['floor']; print('\nshare of time: borders %.0f %%, no voice %.0f %%' % tuple(100 * np.mean(share, 0)))
    print('%-22s %14s %14s   share of the gap, slow and fast (sentences lower)' % ('n = 8, +- 1 SE', 'slow, dB', 'fast'))
    for k, r in R.items(): h = (a - r).mean(0) / (a - b).mean(0); print('%-22s %5.2f +- %4.2f  %5.3f +- %5.3f   %4.0f %% (%d)  %4.0f %% (%d)' % (k, r[:, 0].mean(), r[:, 0].std(ddof=1) / 8 ** .5, r[:, 1].mean(), r[:, 1].std(ddof=1) / 8 ** .5, 100 * h[0], (r[:, 0] < a[:, 0]).sum(), 100 * h[1], (r[:, 1] < a[:, 1]).sum()))
    print('\nmovement of the band levels in voiced sound, ours over the recording: under 4 Hz, 4 to 25 Hz'); m = np.array(M.pop('rec'))
    for k, r in M.items(): r = np.array(r) / m; print('%-22s %.2f +- %.2f   %.2f +- %.2f' % (k, *sum(((r[:, j].mean(), r[:, j].std(ddof=1) / 8 ** .5) for j in (0, 1)), ())))
