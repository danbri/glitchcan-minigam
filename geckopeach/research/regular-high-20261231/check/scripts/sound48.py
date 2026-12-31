"""New against present at 48 kHz, for each file with the same noise: bands, clicks, highest sample, level, how far the two are apart, and the longest and largest change of the pulse times.   python3 sound48.py <present-new,...> <folder> ...     (folders of say.mjs, with <form>48/<noise>/)
apart: energy of the difference under the voice, dB, after the best place (whole files; the woman's pulses move, so there it only says that they move)."""
import glob, os, sys, numpy as np, soundfile as sf; from scipy.signal import welch, firwin, fftconvolve, resample_poly
H = os.path.dirname(os.path.abspath(__file__)) + '/../../../'; s = open(H + 'learned-correction-20261230/scripts/faults.py').read(); exec(s[s.index('def lines'):s.index("if sys.argv[1] == 'true'")]); E = [70, 250, 500, 1000, 2500, 5000, 7200, 9000, 11000, 14000]; db = lambda v: 10 * np.log10(v + 1e-20)
for pair in sys.argv[1].split(','):
    a, b = pair.split('-')
    for d in sys.argv[2:]:
        F = sorted(glob.glob(f'{d}/{a}48/*/*.wav')); P = {a: 0, b: 0}; C = {a: 0, b: 0}; K = {a: 0, b: 0}; L = []; A = []; sec = 0; more = []
        for f in F:
            g = f.replace(f'/{a}48/', f'/{b}48/'); x, y = sf.read(f)[0], sf.read(g)[0]; n = min(len(x), len(y)); sec += n / 48000; c = []
            for m, v in ((a, x), (b, y)): q, p = welch(v, 48000, nperseg=960); P[m] = P[m] + p; j = jumps(v, 48000, 7000) * len(v) / 48000; c.append(j); C[m] += j; K[m] = max(K[m], np.abs(v).max())
            L.append(db(np.mean(y ** 2)) - db(np.mean(x ** 2))); A.append(db(np.mean((x[:n] - y[:n]) ** 2)) - db(np.mean(x ** 2)))
            if c[1] - c[0] > 1: more.append((os.path.basename(f), round(c[0]), round(c[1])))
        w = lambda m: np.array([db(P[m][(q >= u) & (q < v)].sum()) for u, v in zip(E, E[1:])]); print(pair, d, len(F), 'files | bands', *('%+.2f' % v for v in w(b) - w(a)), '| clicks/s %.3f -> %.3f' % (C[a] / sec, C[b] / sec), '| highest %.2f -> %.2f' % (K[a], K[b]), '| level %+.2f (most %.2f)' % (np.mean(L), np.max(np.abs(L))), '| apart %.1f dB (%.1f to %.1f)' % (np.mean(A), min(A), max(A)), more, flush=True)
