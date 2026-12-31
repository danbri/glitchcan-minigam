"""The change of the period, for each loudness and each distance, also after a room, noise and MP3.   python3 folds.py <m|w> <out.json> [HOW=<how>] name=<glob> ...
The series of the periods is that of ../../../pulse-20261229/scripts/regular.py (no change). how: dry, room15, room10 (0.2 s, tail 15 or 10 dB down), noise35 (pink, 35 dB under the voice), mp3 (64 kbit/s), all (room15 + noise35 + mp3).
Change at distance m: period k against the mean of the periods k-m and k+m, x (2/3)^.5, spread in % (middle of the size / 0.6745). m = 1 and 3 in the loud half are period_1 and period_3 of the record.
python3 folds.py table <out.json> <our names>         python3 folds.py test       made vowels with known changes at 200 Hz, dry and in the rooms"""
import glob, io, json, os, subprocess, sys, numpy as np, soundfile as sf; from multiprocessing import Pool; from scipy.signal import resample_poly, fftconvolve, butter, sosfiltfilt
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../../pulse-20261229/scripts', H + '/../../scripts']; import regular
M = (1, 2, 3, 5, 8); L = {'half': None, '0 to -4': (-4, 99), '-4 to -8': (-8, -4), '-8 to -14': (-14, -8), '-14 to -24': (-24, -14)}; SB = butter(4, [1000, 2500], 'band', fs=16000, output='sos')
def change(x, how, seed=0):
    r = np.random.default_rng(seed + 11); x = np.asarray(x, float); x = x / np.abs(x).max() * .5
    if how in ('room15', 'room10', 'all'): n = 3200; h = r.normal(size=n) * 10 ** (-3 * np.arange(n) / n); h[:48] = 0; h *= 10 ** (-(10 if how == 'room10' else 15) / 20) / np.sqrt((h ** 2).sum()); h[0] = 1; x = fftconvolve(x, h)[:len(x)]
    if how in ('noise35', 'all'): z = np.fft.rfft(r.normal(size=len(x))); v = np.fft.irfft(z / np.sqrt(np.maximum(1, np.arange(len(z)))), len(x)); e = sosfiltfilt(SB, x) ** 2; x = x + v * np.sqrt(e[e > e.max() * .01].mean() / np.mean(sosfiltfilt(SB, v) ** 2)) * 10 ** (-35 / 20)
    if how in ('mp3', 'all'): b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '16000', '-ac', '1', '-i', '-', '-ar', '44100', '-b:a', '64k', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout; x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], input=b, capture_output=True, check=True).stdout, np.float32).astype(float)
    return x
def job(a):
    f, how, k = a; x = f
    if isinstance(f, str): x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; g = np.gcd(16000, fs); x = resample_poly(x, 16000 // g, fs // g) if fs != 16000 else x
    F, S = regular.one(x if how == 'dry' else change(x, how, k)); return [(r['e'], r['r']) for r in F if r['v'] and r['r'] > .6], S
def numbers(R):
    E = [e for F, _ in R for e, _ in F]; top = np.percentile([10 * np.log10(q[5]) for _, S in R for s in S for q in s], 90); O = {l: {m: [] for m in M} for l in L}
    for F, S in R:
        if not F: continue
        em = np.median([e for e, _ in F])
        for s in S:
            lp = np.log(s[:, 1]); d = 10 * np.log10(s[:, 5]) - top
            for l, b in L.items():
                ok = (s[:, 2] > .6) & ((s[:, 5] > em) if b is None else (d > b[0]) & (d <= b[1]))
                for m in M:
                    if len(lp) > 2 * m: g = ok[m:-m] & (s[2 * m:, 2] > .6) & (s[:-2 * m, 2] > .6) & ((ok[2 * m:] & ok[:-2 * m]) if b is None else True); O[l][m] += ((lp[m:-m] - .5 * (lp[2 * m:] + lp[:-2 * m]))[g] * (2 / 3) ** .5).tolist()
    return {l: {str(m): round(100 * float(np.median(np.abs(v)) / .6745), 3) if len(v) > 60 else None for m, v in o.items()} for l, o in O.items()} | {'irr_low': round(float(10 * np.log10((lambda r: (1 - r) / r)(np.median([r for F, _ in R for e, r in F])))), 2)}
if __name__ == '__main__':
    P = Pool(2)
    if sys.argv[1] == 'test':
        import depth
        for n, a in {'none': {}, 'white .1': dict(jit=.001), 'white .3': dict(jit=.003), 'wander .5': dict(walk=.005), 'wander 1': dict(walk=.01)}.items():
            Y = P.map(depth._made, [dict(a, f0=200, noise=-26, seed=s) for s in range(4)])
            for how in ('dry', 'room15', 'room10', 'noise35', 'mp3', 'all'): o = numbers(P.map(job, [(y, how, k) for k, y in enumerate(Y)])); print('%-10s %-8s' % (n, how), *('%s: %s' % (m, o['half'][m]) for m in map(str, M)), 'irr_low', o['irr_low'], flush=True)
    elif sys.argv[1] == 'table':
        J = json.load(open(sys.argv[2])); Z = [n for n in J if n.split('/')[0] in sys.argv[3].split(',')]; N = [n for n in J if n not in Z]; print(len(N), 'readers: least / 10 % / middle / 90 % / most | ours: value (readers over it)')
        for l in L:
            for m in map(str, M): v = np.array([J[n][l][m] for n in N if J[n][l][m] is not None]); print('%-10s %s' % (l, m), ' / '.join('%.2f' % q for q in np.percentile(v, [0, 10, 50, 90, 100])), '|', '  '.join('%s %s (%d)' % (n, J[n][l][m], (v > (J[n][l][m] or 0)).sum()) for n in Z), 'of', len(v))
    else:
        out = sys.argv[2]; J = json.load(open(out)) if os.path.exists(out) else {}; how = 'dry'
        for a in sys.argv[3:]:
            n, g = a.split('=', 1)
            if n == 'HOW': how = g; continue
            n += '' if how == 'dry' else '/' + how
            if n in J: continue
            F = sorted(glob.glob(g)); F = [F[int(i)] for i in np.linspace(0, len(F) - 1, min(24, len(F)))]; J[n] = numbers(P.map(job, [(f, how, k) for k, f in enumerate(F)])); print(n, J[n]['half'], J[n]['irr_low'], flush=True); json.dump(J, open(out, 'w'))
