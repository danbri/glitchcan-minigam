"""How regular is a voice? One method without pulse instants (README, section 2).
  python3 regular.py test                          the method on made vowels with known values
  python3 regular.py <out.json> name=<glob of wav> ...
measure(list of sounds at 16 kHz) -> dict. beat = 2 |mean|: a noise with the energy 1 + cos has 1.0, a flat one 0, a short burst up to 2."""
import glob, json, os, sys
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np, scipy.signal as ss, parselmouth
from multiprocessing import Pool
FS, U = 16000, 64000; BANDS = dict(main=(80, 1500), low=(100, 1000), mid=(1000, 3000), high=(3000, 7000), up=(1500, 5000)); SOS = {k: ss.butter(4, b, 'band', fs=U, output='sos') for k, b in BANDS.items()}
def ncc(X, t, W, lags):
    """a = W samples round t; the same number of samples `lags` earlier. Correlation at each lag, a, size of a"""
    i = t - W // 2; a = X[i:i + W]; s = X[i - lags[-1]:i - lags[0] + W]; q = np.cumsum(np.r_[0., s * s]); return np.correlate(s, a, 'valid')[::-1] / np.sqrt((q[W:] - q[:-W])[::-1] * (a @ a) + 1e-20), a
def peak(c, k):
    if 0 < k < len(c) - 1: d = c[k - 1] - 2 * c[k] + c[k + 1]; return k + (.5 * (c[k - 1] - c[k + 1]) / d if d < 0 else 0.)
    return float(k)
def one(x):
    x = np.asarray(x, float); x = x / (np.abs(x).max() + 1e-9); X = ss.resample_poly(x, 4, 1); B = {k: ss.sosfiltfilt(s, X) for k, s in SOS.items()}; n = len(X); pi = parselmouth.Sound(x, FS).to_pitch_ac(.005, 60., voicing_threshold=.4, octave_cost=.02, pitch_ceiling=260.); tp, fp = pi.xs(), pi.selected_array['frequency']; e = np.convolve(B['main'] ** 2, np.ones(1600) / 1600, 'same'); ok = lambda t: tp[0] < t < tp[-1] and fp[min(len(fp) - 1, int(round((t - tp[0]) / .005)))] > 0
    f0 = lambda t: fp[min(len(fp) - 1, max(0, int(round((t - tp[0]) / .005))))]; F = []; S = []; loud = e > e.max() * 1e-3; W = 1600
    # voiced stretches
    v = fp > 0; j = np.flatnonzero(np.diff(np.r_[0, v.astype(int), 0])); st = [(tp[a], tp[b - 1]) for a, b in zip(j[::2], j[1::2])]
    for t in np.arange(.08, n / U - .03, .005):
        i = int(t * U)
        if not loud[i]: continue
        r = dict(e=e[i], v=ok(t), t=t); F.append(r)
        if not r['v'] or i - W // 2 - 4 * 1.2 * U / f0(t) < 0: r['v'] = False; continue
        P = U / f0(t); L = np.arange(int(P * .88), int(P * 1.12) + 2); c, _ = ncc(B['low'], i, W, L); k = c.argmax(); P1 = L[k]; r['r'] = c[k]; r['P'] = P1 / U; r['irr'] = {}
        for m in (1, 2, 4):
            if m == 1: base = P1
            else: s = int(.03 * m * P1) + 8; Lm = np.arange(m * P1 - s, m * P1 + s + 1); c, _ = ncc(B['low'], i, W, Lm); base = Lm[c.argmax()]; r['r%d' % m] = c.max()
            for b in ('low', 'mid', 'high'):
                q = 26 if b != 'low' else 6; Lb = np.arange(base - q, base + q + 1); c, a = ncc(B[b], i, W, Lb); k = c.argmax(); r['irr'][b, m] = c[k]
                if m == 1 and b != 'low':
                    y = B[b][i - W // 2 - Lb[k]:i - W // 2 - Lb[k] + W]; g = np.sqrt((a @ a) / (y @ y + 1e-20)); w = np.hanning(W) * np.exp(-2j * np.pi * np.arange(W) / P1); d, s_ = (a - g * y) ** 2, (a + g * y) ** 2; z = lambda q: (w @ q) / (np.abs(w) @ q + 1e-20); p = z(s_); r['beat', b] = z(d) * np.conj(p) / (abs(p) + 1e-9); r['sbeat', b] = abs(p)
        D = next(((t - a, b_ - t) for a, b_ in st if a <= t <= b_), (0, 0)); r['pos'] = 'mid' if min(D) > .05 else 'start' if D[0] <= D[1] else 'end'; r['long'] = sum(D) > .15
    # the series of periods and strengths: a window of half a period on the loudest moment of a period moves from pulse to pulse
    M_ = B['main']; en = np.convolve(M_ ** 2, np.hanning(130), 'same')
    for a, b in st:
        t = a * U; ser = []
        while t < b * U:
            P = U / f0(t / U); s_ = int(P * (.5 if not ser else .12)); i = int(round(t)); 
            if i + int(2.2 * P) > n or i - int(P) < 0: break
            t += (1. if not ser else .3) * (i - s_ + en[i - s_:i + s_ + 1].argmax() - t); i0 = int(round(t)) - int(.25 * P); h = int(.6 * P); w_ = np.hanning(h + 2)[1:-1]; w = M_[i0:i0 + h]
            L = np.arange(int(P * .85), int(P * 1.15) + 2); z = M_[i0 + L[0]:i0 + L[-1] + h]; c = np.correlate(z, w_ * w, 'valid') / np.sqrt(np.correlate(z * z, w_, 'valid') * (w * w @ w_) + 1e-20); k = c.argmax(); p = L[0] + peak(c, k); q = int(round(p)); j0 = int(round(t)) - q // 5; ser.append([t / U, p / U, c[k], *[10 * np.log10(np.mean(B[g][j0:j0 + q] ** 2) + 1e-12) for g in ('main', 'up')], e[int(round(t))]]); t += p
        if len(ser) >= 7: S.append(np.array(ser))
    return F, S
sd = lambda v: float(np.median(np.abs(v)) / .6745) if len(v) else float('nan')
def measure(xs, pool=None):
    R = list((pool.map if pool else map)(one, xs)); O = {}; irr = {}; bt = {}; per = {1: [], 3: []}; st = {(g, m): [] for g in ('low', 'high') for m in (1, 3)}; ed = {k: [] for k in ('start', 'mid', 'end')}; nf = nc = ncl = ncr = nv = 0
    for F, S in R:
        v = [r for r in F if r['v']]; cl = [r for r in v if r['r'] > .6]; nf += len(F); ncl += len(cl); nv += len(v); ncr += sum(r['r2'] > r['r'] + .1 or r['P'] > .0143 for r in v)
        if not cl: continue
        em = np.median([r['e'] for r in cl])
        for r in cl:
            if r['long']: ed[r['pos']].append(r['r'])
            if r['e'] > em: [irr.setdefault(k, []).append(q) for k, q in r['irr'].items()]; [bt.setdefault(b, []).append(r['beat', b]) for b in ('mid', 'high')]
        for s in S:
            lp = np.log(s[:, 1]); good = (s[:, 2] > .6) & (s[:, 5] > em)
            for m in (1, 3):
                g = good[m:-m] & good[2 * m:] & good[:-2 * m]; h = lambda y: ((y[m:-m] - .5 * (y[2 * m:] + y[:-2 * m]))[g] * (2 / 3) ** .5).tolist(); per[m] += h(lp); st['low', m] += h(s[:, 3]); st['high', m] += h(s[:, 4])
    db = lambda r: float(10 * np.log10((1 - r) / r)); md = lambda q: db(np.clip(np.median(q), .02, .9999)) if len(q) else float('nan')
    for (b, m), q in irr.items(): O[f'irr_{b}_{m}'] = md(q)
    for m in (1, 3): O[f'period_{m}'] = 100 * sd(per[m]); O[f'strength_low_{m}'] = sd(st['low', m]); O[f'strength_high_{m}'] = sd(st['high', m])
    for b, q in bt.items(): z = np.mean(q); O[f'beat_{b}'] = float(2 * abs(z)); O[f'beatat_{b}'] = float(-np.angle(z) / 2 / np.pi)
    O['edge_start'], O['edge_end'] = md(ed['start']) - md(ed['mid']), md(ed['end']) - md(ed['mid']); O['clear'] = ncl / max(nf, 1); O['creak'] = ncr / max(nv, 1); O['frames'] = len(irr.get(('low', 1), [])); O['periods'] = len(per[1]); return {k: round(v, 3) for k, v in O.items()}
KEYS = 'irr_low_1 irr_low_2 irr_low_4 irr_mid_1 irr_mid_2 irr_mid_4 irr_high_1 irr_high_4 period_1 period_3 strength_low_1 strength_low_3 strength_high_1 strength_high_3 beat_mid beatat_mid beat_high beatat_high edge_start edge_end clear creak'.split()
def table(O, keys=KEYS): print('%-15s' % '' + ''.join('%9s' % n[:9] for n in O)); [print('%-15s' % k + ''.join('%9.2f' % o[k] for o in O.values())) for k in keys]
def made(jit=0., walk=0., shim=0., noise=None, beat=0., seed=0, sec=6., move=1.):
    """a vowel with moving pitch and formants. jit, walk: period changes (white, and AR 0.74), part of 1; shim dB; noise dB (irregular over regular, 0.1 to 1 kHz); beat 0 or 1. -> sound, its true irr of the three bands from the noise alone"""
    r = np.random.default_rng(seed); n = int(sec * U); t = np.arange(n) / U; g = [.01]; w = 0.
    while g[-1] < sec: w = .74 * w + walk * (1 - .74 ** 2) ** .5 * r.normal(); g.append(g[-1] + 1 / (110 * (1 + .12 * move * np.sin(2 * np.pi * .7 * g[-1]))) * (1 + jit * r.normal() + w))
    g = np.array(g); k = np.clip(np.searchsorted(g, t, 'right') - 1, 0, len(g) - 2); u = np.clip((t - g[k]) / (g[k + 1] - g[k]), 0, 1); A = 10 ** (shim * r.normal(size=len(g)) / 20); T0 = g[k + 1] - g[k]
    op = np.where(u > .4, np.sin(np.pi * (u - .4) / .45) * np.exp((u - .4) * 5), 0.) * (u < .9); src = np.where(u < .3, -np.exp(-u * T0 / .0002), 0.) * 14 + op * .5; src = src * A[k]; src -= src.mean(); nz = r.normal(size=n) * np.sqrt(1 + beat * np.cos(2 * np.pi * u))
    def tube(y):
        o = np.zeros(n); h = 640; W = np.hanning(2 * h + 1)[:-1]; y = np.pad(y, (0, 8 * h))
        for a in range(0, n - 2 * h, h):
            q = np.fft.rfft(y[a:a + 2 * h] * W, 8192); f = np.fft.rfftfreq(8192, 1 / U); H = np.ones(len(f), complex); m = move * np.sin(2 * np.pi * 1.1 * a / U)
            for F_, b in ((600 * (1 + .15 * m), 80), (1200 * (1 - .1 * m), 100), (2500, 140), (3500, 200), (4500, 300)): H *= F_ ** 2 / (F_ ** 2 - f ** 2 + 1j * f * b)
            z = np.fft.irfft(q * H); o[a:a + 8192] += z[:max(0, min(8192, n - a))]
        return o
    s, z = tube(src), tube(ss.lfilter([1], [1, -.9], nz)); bp = lambda y, b: np.mean(ss.sosfiltfilt(SOS[b], y) ** 2); G = 0. if noise is None else np.sqrt(10 ** (noise / 10) * bp(s, 'low') / bp(z, 'low')); tr = [10 * np.log10(G * G * bp(z, b) / bp(s, b) + 1e-12) for b in ('low', 'mid', 'high')]; y = ss.resample_poly(s + G * z, 1, 4); return y / np.abs(y).max() * .5, tr
def _m(a): return made(**a)
if __name__ == '__main__':
    pool = Pool(3)
    if sys.argv[1] == 'test':
        C = {'clean': {}, 'jit.5': dict(jit=.005), 'jit1': dict(jit=.01), 'jit2': dict(jit=.02), 'walk1': dict(walk=.01), 'shim.5': dict(shim=.5), 'shim1': dict(shim=1.), 'n-20': dict(noise=-20), 'n-14': dict(noise=-14), 'n-8': dict(noise=-8), 'n-14beat': dict(noise=-14, beat=1.), 'n-14j1s1': dict(noise=-14, jit=.01, shim=1.)}; O = {}
        for n, a in C.items(): y = pool.map(_m, [dict(a, seed=s) for s in range(4)]); O[n] = measure([q[0] for q in y], pool); O[n]['true'] = [round(float(v), 1) for v in y[0][1]]
        table(O); print('true irr', {k: o['true'] for k, o in O.items() if 'n-' in k}); json.dump(O, open(os.path.dirname(os.path.abspath(__file__)) + '/../data/method-test.json', 'w'), indent=1)
    else:
        import soundfile as sf; f = sys.argv[1]; O = json.load(open(f)) if os.path.exists(f) else {}
        for s in sys.argv[2:]: n, g = s.split('=', 1); O[n] = measure([sf.read(p)[0] for p in sorted(glob.glob(g))], pool)
        table(O); json.dump(O, open(f, 'w'), indent=1)
