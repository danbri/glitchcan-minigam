"""The irregular part of a woman's voice: how much, and where. From ../../pulse-20261229/scripts/regular.py, without pulse instants; pitch 90 to 450 Hz.
  python3 irregular.py test                        on made vowels with known values
  python3 irregular.py <out.json> <name>=<folder of wav and json with the sounds> ... [late=0.011 for our own voices: name+=...]
Bands B (Hz), loudness steps L (dB under the loud part of the sentence). irr = irregular over regular part, dB, one period apart. period, strength: change from pulse to pulse at 1, 3, 10 pulses' distance.
beat: how strongly the irregular part follows the period (0 flat, 1 full, up to 2) and where (part of a period after the loudest moment of the same band). place: first and last 40 ms of a voiced part, last 200 ms of the voice of a sentence."""
import glob, json, os, sys
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np, scipy.signal as ss, parselmouth, soundfile as sf
from multiprocessing import Pool
FS, U, W = 16000, 64000, 1280; B = [(100, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 7500)]; SOS = [ss.butter(4, b, 'band', fs=U, output='sos') for b in B]; LOW = ss.butter(4, (100, 1000), 'band', fs=U, output='sos'); MAIN = ss.butter(4, (80, 1500), 'band', fs=U, output='sos'); L = [(-4, 9), (-8, -4), (-12, -8), (-18, -12)]
VOICED = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW M N NG L R W Y'.split())
def ncc(X, i, lags, w=W):
    a = X[i - w // 2:i - w // 2 + w]; s = X[i - w // 2 - lags[-1]:i - w // 2 - lags[0] + w]; q = np.cumsum(np.r_[0., s * s]); return np.correlate(s, a, 'valid')[::-1] / np.sqrt((q[w:] - q[:-w])[::-1] * (a @ a) + 1e-20), a
def peak(c, k):
    if 0 < k < len(c) - 1: d = c[k - 1] - 2 * c[k] + c[k + 1]; return k + (.5 * (c[k - 1] - c[k + 1]) / d if d < 0 else 0.)
    return float(k)
def one(a):
    f, late = a; x, fs = sf.read(f); x = x.mean(1) if x.ndim > 1 else x; x = ss.resample_poly(x, FS, fs) if fs != FS else x; x = x / np.abs(x).max(); ph = f[:-3] + 'json'; ph = json.load(open(ph)) if os.path.exists(ph) else None
    X = ss.resample_poly(x, 4, 1); n = len(X); Y = [ss.sosfiltfilt(s, X) for s in SOS]; lo = ss.sosfiltfilt(LOW, X); ma = ss.sosfiltfilt(MAIN, X); e = np.convolve(ma ** 2, np.ones(W) / W, 'same'); p = parselmouth.Sound(x, FS).to_pitch_ac(.005, 90., 15, False, .03, .4, .02, .35, .14, 450.); tp, fp = p.xs(), p.selected_array['frequency']; mx = np.percentile(e[::320][e[::320] > e.max() * 1e-3], 95); lev = lambda i: 10 * np.log10(e[i] / mx + 1e-9)
    v = fp > 0; j = np.flatnonzero(np.diff(np.r_[0, v.astype(int), 0])); st = [(tp[a], tp[b - 1]) for a, b in zip(j[::2], j[1::2])]; med = np.median(fp[v]); F = []; last = max([q['t1'] + late for q in ph if q['p'] in VOICED], default=0) if ph else st[-1][1]; ends = []
    for t, f0 in zip(tp, fp):
        i = int(t * U)
        if f0 == 0 or i - W - 1.2 * U / f0 < 0 or i + W > n or lev(i) < -18: continue
        P = U / f0; l = np.arange(int(P * .88), int(P * 1.12) + 2); c, _ = ncc(lo, i, l); P1 = l[c.argmax()]; r = [t, f0, lev(i), c.max()]; bt = []
        for k, y in enumerate(Y):
            q = 12 if k < 2 else 26; l = np.arange(P1 - q, P1 + q + 1); c, a_ = ncc(y, i, l); m = c.argmax(); r.append(c[m]); z = y[i - W // 2 - l[m]:i - W // 2 - l[m] + W]; g = np.sqrt((a_ @ a_) / (z @ z + 1e-20)); w = np.hanning(W) * np.exp(-2j * np.pi * np.arange(W) / P1); h = lambda s: (w @ s) / (np.abs(w) @ s + 1e-20); s_ = h((a_ + g * z) ** 2); bt.append(h((a_ - g * z) ** 2) * np.conj(s_) / (abs(s_) + 1e-9))
        D = next(((t - a, b - t) for a, b in st if a <= t <= b), (0, 0)); F.append(([*r, D[0], D[1], last - t], bt))
    # the voiced sounds at the end: frames with energy, clear or not
    if ph:
        for t in np.arange(max(0, last - .2), last, .005):
            i = int(t * U)
            if i + W < n and lev(i) > -30: k = min(len(fp) - 1, max(0, int(round((t - tp[0]) / .005)))); ends.append([last - t, fp[k] / med, lev(i)])
    S = []; en = np.convolve(ma ** 2, np.hanning(64), 'same')
    for a, b in st:
        t = a * U; ser = []
        while t < b * U:
            P = U / fp[min(len(fp) - 1, max(0, int(round((t / U - tp[0]) / .005))))] if fp[min(len(fp) - 1, max(0, int(round((t / U - tp[0]) / .005))))] else P; s_ = int(P * (.5 if not ser else .12)); i = int(round(t))
            if i + int(2.2 * P) > n or i - int(P) < 0: break
            t += (1. if not ser else .3) * (i - s_ + en[i - s_:i + s_ + 1].argmax() - t); i0 = int(round(t)) - int(.25 * P); h = int(.6 * P); w_ = np.hanning(h + 2)[1:-1]; w = ma[i0:i0 + h]; l = np.arange(int(P * .8), int(P * 1.2) + 2); z = ma[i0 + l[0]:i0 + l[-1] + h]
            if len(z) < l[-1] - l[0] + h: break
            c = np.correlate(z, w_ * w, 'valid') / np.sqrt(np.correlate(z * z, w_, 'valid') * (w * w @ w_) + 1e-20); k = c.argmax(); per = l[0] + peak(c, k); q = int(round(per)); j0 = int(round(t)) - q // 5; ser.append([per / U, c[k], *[10 * np.log10(np.mean(y[j0:j0 + q] ** 2) + 1e-12) for y in (ma, Y[2])], lev(min(n - 1, int(round(t))))]); t += per
        if len(ser) >= 7: S.append(np.array(ser))
    return F, S, ends, med
sd = lambda v: float(np.median(np.abs(v)) / .6745) if len(v) > 9 else float('nan')
db = lambda r: float(10 * np.log10(1 / np.clip(np.median(r), .02, .9999) - 1)) if len(r) > 9 else float('nan')
def measure(files, late=0., pool=None):
    R = list((pool.map if pool else map)(one, [(f, late) for f in files])); F = np.array([q[0] for r in R for q in r[0]]); BT = np.array([q[1] for r in R for q in r[0]]); O = dict(frames=len(F), pitch=float(np.median(F[:, 1])))
    st = np.concatenate([12 * np.log2(np.array([q[0][1] for q in r[0]]) / r[3]) for r in R if r[0]]); inner = np.minimum(F[:, 9], F[:, 10]) > .04
    table = lambda m: [db(F[m, 4 + k]) for k in range(5)]
    O['irr'] = [table((F[:, 2] >= a) & (F[:, 2] < b)) for a, b in L]; O['share'] = [float(((F[:, 2] >= a) & (F[:, 2] < b)).mean()) for a, b in L]
    O['irr_all'] = table(F[:, 2] > -99); loud = (F[:, 2] > -8) & inner
    O['irr_pitch'] = [table(loud & (st >= a) & (st < b)) for a, b in ((-20, -2), (-2, 2), (2, 20))]
    O['irr_place'] = dict(start=table((F[:, 9] <= .04) & (F[:, 2] > -12)), middle=table(inner & (F[:, 2] > -12)), end=table((F[:, 10] <= .04) & (F[:, 2] > -12)), last200=table((F[:, 11] < .2)), last200_level=[float(np.median(F[F[:, 11] < .2, 2]))] if (F[:, 11] < .2).sum() > 9 else [])
    O['beat'] = [[float(2 * abs(np.mean(BT[(F[:, 2] >= a) & (F[:, 2] < b), k]))) for k in range(5)] for a, b in ((-8, 9), (-18, -8))]; O['beat_at'] = [float(-np.angle(np.mean(BT[F[:, 2] >= -8, k])) / 2 / np.pi) for k in range(5)]
    P = {}
    for s in (s for r in R for s in r[1]):
        lp = np.log(s[:, 0]); l = s[:, 4]
        for m in (1, 3, 10):
            if len(s) <= 2 * m: continue
            ok = (s[m:-m, 1] > .5) & (s[2 * m:, 1] > .5) & (s[:-2 * m, 1] > .5); h = lambda y: (y[m:-m] - .5 * (y[2 * m:] + y[:-2 * m])) * (2 / 3) ** .5
            for g, y in (('period', lp), ('strength', s[:, 2]), ('strength_mid', s[:, 3])):
                for q, z in zip(l[m:-m][ok], h(y)[ok]):
                    for b, (a_, b_) in enumerate(L):
                        if a_ <= q < b_: P.setdefault((g, m, b), []).append(z)
    for g, c in (('period', 100), ('strength', 1), ('strength_mid', 1)): O[g] = {str(m): [c * sd(P.get((g, m, b), [])) for b in range(len(L))] for m in (1, 3, 10)}
    # does a long period follow a short one (creak: -1; slow drift: near 1)?
    q = [np.corrcoef(np.diff(np.log(s[:, 0]))[:-1], np.diff(np.log(s[:, 0]))[1:])[0, 1] for r in R for s in r[1] if len(s) > 12]; O['period_next'] = float(np.nanmedian(q)) if q else float('nan')
    E = np.array([q for r in R for q in r[2]])
    if len(E): O['last'] = {n: dict(frames=int(m.sum()), no_pitch=float((E[m, 1] == 0).mean()), low=float(((E[m, 1] > 0) & (E[m, 1] < .65)).mean()), level=float(np.median(E[m, 2]))) for n, m in (('last50', E[:, 0] < .05), ('50to100', (E[:, 0] >= .05) & (E[:, 0] < .1)), ('100to200', E[:, 0] >= .1))}
    return O
def show(O):
    f = lambda v, d=1: ' '.join('%6.*f' % (d, z) for z in v)
    print('irregular over regular, dB; bands', B)
    for i, l in enumerate(L):
        for n, o in O.items(): print('  loud %4d to %3d %-9s' % (*l, n), f(o['irr'][i]), '| period', f([o['period'][m][i] for m in ('1', '3', '10')], 2), '| strength', f([o['strength'][m][i] for m in ('1', '3', '10')], 2), '| mid', f([o['strength_mid']['1'][i]], 2), '| frames %.2f' % o['share'][i])
    for n, o in O.items(): print('%-9s pitch %.0f, next %.2f' % (n, o['pitch'], o['period_next']), '| beat loud', f(o['beat'][0], 2), 'weak', f(o['beat'][1], 2), 'at', f(o['beat_at'], 2))
    for k in ('start', 'middle', 'end', 'last200'):
        for n, o in O.items(): print('  %-8s %-9s' % (k, n), f(o['irr_place'][k]))
    for i, k in enumerate(('low pitch', 'middle', 'high')):
        for n, o in O.items(): print('  %-9s %-9s' % (k, n), f(o['irr_pitch'][i]))
    for n, o in O.items():
        if 'last' in o: print(n, {k: {a: round(b, 2) for a, b in v.items()} for k, v in o['last'].items()})
def made(a):
    """a vowel at 200 Hz with moving pitch and formants; jit: % white, slow: % AR 0.8, shim: dB, noise: dB against the vowel (100 to 1000 Hz), beat"""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../pulse-20261229/scripts'); jit, slow, shim, noise, beat, seed, f = a; r = np.random.default_rng(seed); n = 6 * U; t = np.arange(n) / U; g = [.01]; w = 0
    while g[-1] < 6: w = .8 * w + slow * .6 * r.normal(); g.append(g[-1] + 1 / (200 * (1 + .12 * np.sin(2 * np.pi * .7 * g[-1]))) * (1 + (jit * r.normal() + w) / 100))
    g = np.array(g); k = np.clip(np.searchsorted(g, t, 'right') - 1, 0, len(g) - 2); T0 = g[k + 1] - g[k]; u = np.clip((t - g[k]) / T0, 0, 1); A = 10 ** (shim * r.normal(size=len(g)) / 20); src = np.where(u < .5, -np.exp(-u * T0 / .0002), 0.) * 14 + np.where(u > .4, np.sin(np.pi * (u - .4) / .45) * np.exp((u - .4) * 5), 0.) * (u < .9) * .5; src *= A[k]; src -= src.mean(); nz = r.normal(size=n) * np.sqrt(1 + beat * np.cos(2 * np.pi * u))
    def tube(y):
        o = np.zeros(n + 9000); h = 640; win = np.hanning(2 * h + 1)[:-1]; fr = np.fft.rfftfreq(8192, 1 / U)
        for a in range(0, n - 2 * h, h):
            m = np.sin(2 * np.pi * 1.1 * a / U); H = np.ones(len(fr), complex)
            for F_, b in ((600 * (1 + .15 * m), 80), (1500 * (1 - .1 * m), 100), (2800, 140), (3900, 200), (5000, 300)): H *= F_ ** 2 / (F_ ** 2 - fr ** 2 + 1j * fr * b)
            o[a:a + 8192] += np.fft.irfft(np.fft.rfft(y[a:a + 2 * h] * win, 8192) * H)
        return o[:n]
    s, z = tube(src), tube(ss.lfilter([1], [1, -.9], nz)); bp = lambda y: np.mean(ss.sosfiltfilt(LOW, y) ** 2); y = s + (0 if noise is None else np.sqrt(10 ** (noise / 10) * bp(s) / bp(z))) * z; y = ss.resample_poly(y, 1, 4); sf.write(f, y / np.abs(y).max() * .5, FS); return f
if __name__ == '__main__':
    A = sys.argv[1:]
    with Pool(2) as pool:
        if A[0] == 'test':
            import tempfile; d = tempfile.mkdtemp(dir=os.environ.get('TMPDIR')); C = dict(clean=(0, 0, 0, None, 0), jit_1=(1, 0, 0, None, 0), jit_2=(2, 0, 0, None, 0), slow_1=(0, 1, 0, None, 0), shim_1=(0, 0, 1, None, 0), noise_20=(0, 0, 0, -20, 0), noise_10=(0, 0, 0, -10, 0), beats_10=(0, 0, 0, -10, 1)); O = {n: measure(pool.map(made, [(*c, s, f'{d}/{n}-{s}.wav') for s in range(3)]), 0., pool) for n, c in C.items()}; json.dump(O, open(A[1], 'w'))
            for n, o in O.items(): print('%-9s irr' % n, ' '.join('%6.1f' % z for z in o['irr_all']), '| period', ' '.join('%5.2f' % o['period'][m][0] for m in ('1', '3', '10')), '| strength %.2f' % o['strength']['1'][0], '| beat', ' '.join('%5.2f' % z for z in o['beat'][0]))
        else:
            O = json.load(open(A[0])) if os.path.exists(A[0]) else {}
            for s in A[1:]: n, g = s.split('=', 1); our = n.endswith('+'); n = n.rstrip('+'); O[n] = measure(sorted(glob.glob(g + '/*.wav')), .011 if our else 0., pool)
            json.dump(O, open(A[0], 'w'), indent=0); show({n: o for n, o in O.items() if any(s.startswith(n) for s in A[1:])} if len(A) > 1 else O)
