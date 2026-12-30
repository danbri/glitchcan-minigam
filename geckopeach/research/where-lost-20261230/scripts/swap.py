"""Look inside a step: exchange parts of two sounds with the same times (the teacher and `heard` or `even`).
  python3 swap.py <in.json of inputs.py> <folder of the teacher> <folder of ours> <out folder> <name> [late ms]
-> <out>/<name>-<kind>/<id>.flac:   sizes: our sound, but the loudness of each of 40 bands each 5 ms is the teacher's;  ours_sizes: the teacher's sound with our loudness of each band;
low, mid, high: our sound under 1 kHz, at 1 to 3.5 kHz, over 3.5 kHz, the rest is the teacher's;  voiced: our vowels, nasals and L R W Y in the teacher's sound;  noise: our P T K B D G, hisses and H in the teacher's sound"""
import json, os, sys, numpy as np, soundfile as sf; from scipy.signal import firwin, fftconvolve; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from score import load, MEL
hop, n = 80, 512; w = np.sqrt(np.hanning(n + 1)[:n]); at = (MEL * np.fft.rfftfreq(n, 1 / 16000)).sum(1) / MEL.sum(1); fq = np.fft.rfftfreq(n, 1 / 16000)
def stft(x): return np.fft.rfft(np.lib.stride_tricks.sliding_window_view(np.pad(x, n), n)[::hop] * w)
def pic(X): P = 10 * np.log10(np.abs(X) ** 2 @ MEL.T + 1e-10); P = np.maximum(P, np.percentile(P.max(1), 95) - 55); q = np.hanning(7)[1:-1]; q /= q.sum(); return np.stack([np.convolve(np.pad(c, 2, 'edge'), q, 'valid') for c in P.T], 1)
def back(X, m):
    Y = np.fft.irfft(X) * w; o, u = np.zeros(m + 2 * n), np.zeros(m + 2 * n)
    for k, r in enumerate(Y): o[k * hop:k * hop + n] += r; u[k * hop:k * hop + n] += w ** 2
    return (o / np.maximum(u, 1e-3))[n:n + m]
def as_(x, y):
    """x with the band loudness of y"""
    X, Y = stft(x), stft(y); G = np.clip(pic(Y) - pic(X), -20, 20); return back(X * 10 ** (np.stack([np.interp(fq, at, g) for g in G]) / 20), len(x))
def same(x): return x / np.sqrt((x ** 2).mean()) * .05
def lag(a, b): f = lambda x: np.convolve(np.abs(x), np.hanning(160), 'same')[::16]; a, b = f(a), f(b); a, b = a - a.mean(), b - b.mean(); return int(np.argmax([(a[20:-20] * np.roll(b, -k)[20:-20]).sum() for k in range(-20, 21)]) - 20) * 16
if __name__ == '__main__':
    J, T, F, out, name = json.load(open(sys.argv[1])), *sys.argv[2:6]; lp = [firwin(801, 1000, fs=16000), firwin(801, 3500, fs=16000)]; L = []; TEST = json.load(open(H + '/../data/texts.json'))['test']
    for i, d in J.items():
        if i not in TEST: continue
        f = [f'{F}/{i}.{e}' for e in ('wav', 'flac') if os.path.exists(f'{F}/{i}.{e}')]
        if not f: continue
        t, y = load(f'{T}/{i}.wav'), load(f[0]); m = min(len(t), len(y)); k = lag(t[:m], y[:m]); L.append(k); y = np.roll(np.pad(y, (0, max(0, len(t) - len(y))))[:len(t)], -k); t, y = same(t), same(y); O = dict(sizes=as_(y, t), ours_sizes=as_(t, y)); lo = lambda x, q: fftconvolve(x, lp[q], 'same'); O |= dict(low=lo(y, 0) + t - lo(t, 0), mid=lo(y, 1) - lo(y, 0) + t - lo(t, 1) + lo(t, 0), high=y - lo(y, 1) + lo(t, 1))
        g = np.zeros(len(t)); NO = set('P T K B D G S Z SH ZH F V TH DH HH CH JH'.split())
        for p, a, b in zip(d['p'], d['t0'], d['t1']): g[int(a * 16000):int(b * 16000)] = p in NO
        gap = np.ones(len(t)); [gap.__setitem__(slice(int(a * 16000), int(b * 16000)), 0) for a, b in zip(d['t0'], d['t1'])]; q = np.hanning(162)[1:-1]; q /= q.sum(); g = np.convolve(g, q, 'same'); O |= dict(noise=y * g + t * (1 - g), voiced=y * (1 - g) + t * g)
        for n_, v in O.items(): os.makedirs(f'{out}/{name}-{n_}', exist_ok=True); sf.write(f'{out}/{name}-{n_}/{i}.flac', np.clip(same(v), -.99, .99), 16000)
    print(name, len(L), 'files; our sound comes later by', np.median(L) / 16, 'ms, spread', np.std(L) / 16)
