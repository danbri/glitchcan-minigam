"""Depth between the harmonics (dB) in windows of 4 periods, with the pitch, its change, the loudness and the noise of the quiet parts for each window. README, section 3.
  python3 depth.py test                                         the measure on made vowels with known faults
  python3 depth.py <out.npz> <m|w> name=<glob of wav> ...       one array for each name: columns of COL. Files already there stay.
As life.py of ../../correction-other-half-20261230 (times from the pitch of Praat, as faults48.py): top = power at the harmonics, val = in the middle between them. `n`: what the quiet parts of the file put into `val`."""
import glob, os, sys
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np, soundfile as sf, parselmouth
from multiprocessing import Pool
from scipy.signal import butter, sosfiltfilt, resample_poly
FS = 16000; SOS = butter(4, [70, 7200], 'band', fs=FS, output='sos'); E = [100, 1000, 2500, 5000, 7000]; db = lambda x: 10 * np.log10(x + 1e-14)
COL = 'top0 top1 top2 top3 val0 val1 val2 val3 n0 n1 n2 n3 f0 move loud time file'.split()
def pitch(x, male):
    p = parselmouth.Sound(x, FS).to_pitch_ac(time_step=.005, pitch_floor=60 if male else 110, pitch_ceiling=300 if male else 420); return p.xs(), p.selected_array['frequency']
def windows(x, t):
    """t: 5 pulse times (samples) for each window -> power spectrum on 512 points over 4 periods, per sample"""
    m = 512; w = .5 - .5 * np.cos(2 * np.pi * np.arange(m) / m); u = np.arange(m) / m * 4; i = np.minimum(3, u.astype(int)); f = u - i; pos = t[:, i] * (1 - f) + t[:, i + 1] * f; return np.abs(np.fft.rfft(np.interp(pos, np.arange(len(x)), x) * w, axis=1)) ** 2 / m ** 2
def bands(S, T):
    h = np.arange(1, 90); f = h / T[:, None] * FS; h = h[:63]; f = f[:, :63]; return [np.stack([(S[:, 4 * h + o] * ((f >= a) & (f < b))).sum(1) for a, b in zip(E[:-1], E[1:])], 1) for o in (0, 2)]
def one(a):
    k, x, male = a
    if isinstance(x, str): x, fs = sf.read(x); x = x if x.ndim == 1 else x[:, 0]; g = np.gcd(FS, fs); x = resample_poly(x, FS // g, fs // g) if fs != FS else x
    x = sosfiltfilt(SOS, np.asarray(x, float)); t, f = pitch(x, male); on = f > 0
    if on.sum() < 20: return np.zeros((0, len(COL)))
    s = np.interp(t, t[on], np.log2(f[on])); g = [t[on][0]]; end = t[on][-1]
    while g[-1] < end: g.append(g[-1] + 1 / np.interp(g[-1], t[on], f[on]))
    g = np.array(g); v = np.interp(g, t, on.astype(float)) > .99; T = np.diff(g) * FS; q = g * FS
    I = np.array([i for i in range(2, len(T) - 3) if v[i - 2:i + 4].all() and abs(np.log(T[i + 1] / T[i])) < .1 and q[i - 2] > 40 and q[i + 3] + 40 < len(x)])
    if not len(I): return np.zeros((0, len(COL)))
    top, val = bands(windows(x, np.stack([q[i - 2:i + 3] for i in I])), T[I])
    # noise: the same windows laid on the quiet parts: frames under -40 dB of the loud part and not near voice, else the quietest 3 %
    e = np.convolve(x ** 2, np.ones(480) / 480, 'same')[::80]; tt = np.arange(len(e)) * .005; near = np.convolve(np.interp(tt, t, on.astype(float)) > 0, np.ones(17), 'same') > 0; far = np.flatnonzero(~near & (tt > .03) & (tt < len(x) / FS - .03) & (e > 0))
    if len(far) > 8:
        far = far[np.argsort(e[far])[:max(8, len(far) // 5)]]; T0 = np.median(T[I]); _, nn = bands(windows(x, tt[far][:, None] * FS + (np.arange(5) - 2) * min(T0, 160)), np.full(len(far), T0)); n = nn.mean(0)
    else: n = np.full(4, np.nan)
    c = (g[I - 2] + g[I + 2]) / 2; mv = 12 * (np.interp(c + .02, t, s) - np.interp(c - .02, t, s)) / .04; L = db(top[:, :2].sum(1)); return np.c_[top, val, np.tile(n, (len(I), 1)), 1 / np.diff(g)[I], mv, L, c, np.full(len(I), k)]
def many(files, male, pool): R = np.concatenate(pool.map(one, [(k, f, male) for k, f in enumerate(files)], 4)); R[:, COL.index('loud')] -= np.percentile(R[:, COL.index('loud')], 90); return R
D = lambda R: np.stack([db(R[:, j]) - db(R[:, 4 + j]) for j in range(4)], 1)                                     # depth
DN = lambda R: np.stack([db(np.maximum(R[:, j] - R[:, 8 + j], R[:, j] * .01)) - db(np.maximum(R[:, 4 + j] - R[:, 8 + j], R[:, 4 + j] * .05)) for j in range(4)], 1)  # the noise of the recording taken away
def made(f0=110., jit=0., walk=0., noise=None, beat=0., seed=0, sec=4., move=1.):
    """a vowel with moving formants; pitch f0 +- 12 % x move. jit, walk: period changes, white and AR 0.74, part of 1. noise: dB against the voice in 0.1 to 1 kHz, falls as the voice. (from regular.py of ../../pulse-20261229)"""
    U = 64000; r = np.random.default_rng(seed); n = int(sec * U); t = np.arange(n) / U; g = [.01]; w = 0.
    while g[-1] < sec: w = .74 * w + walk * (1 - .74 ** 2) ** .5 * r.normal(); g.append(g[-1] + 1 / (f0 * (1 + .12 * move * np.sin(2 * np.pi * .7 * g[-1]))) * (1 + jit * r.normal() + w))
    g = np.array(g); k = np.clip(np.searchsorted(g, t, 'right') - 1, 0, len(g) - 2); T0 = g[k + 1] - g[k]; u = np.clip((t - g[k]) / T0, 0, 1); op = np.where(u > .4, np.sin(np.pi * (u - .4) / .45) * np.exp((u - .4) * 5), 0.) * (u < .9); src = np.where(u < .3, -np.exp(-u * T0 / .0002), 0.) * 14 + op * .5; src -= src.mean(); nz = r.normal(size=n) * np.sqrt(1 + beat * np.cos(2 * np.pi * u))
    def tube(y):
        o = np.zeros(n); h = 640; W = np.hanning(2 * h + 1)[:-1]; fr = np.fft.rfftfreq(8192, 1 / U)
        for a in range(0, n - 2 * h, h):
            H = np.ones(len(fr), complex); m = move * np.sin(2 * np.pi * 1.1 * a / U)
            for F_, b in ((600 * (1 + .15 * m), 80), (1200 * (1 - .1 * m), 100), (2500, 140), (3500, 200), (4500, 300)): H *= F_ ** 2 / (F_ ** 2 - fr ** 2 + 1j * fr * b)
            z = np.fft.irfft(np.fft.rfft(y[a:a + 2 * h] * W, 8192) * H); o[a:a + 8192] += z[:max(0, min(8192, n - a))]
        return o
    from scipy.signal import lfilter; s, z = tube(src), tube(lfilter([1], [1, -.9], nz)); B = butter(4, [100, 1000], 'band', fs=U, output='sos'); G = 0. if noise is None else np.sqrt(10 ** (noise / 10) * np.mean(sosfiltfilt(B, s) ** 2) / np.mean(sosfiltfilt(B, z) ** 2)); y = resample_poly(s + G * z, 1, 4); return y / np.abs(y).max() * .5
def _made(a): return made(**a)
if __name__ == '__main__':
    pool = Pool(2)
    if sys.argv[1] == 'test':
        C = {'clean': {}, 'still': dict(move=0.), 'jitter .25 %': dict(jit=.0025), 'jitter .5 %': dict(jit=.005), 'jitter 1 %': dict(jit=.01), 'jitter 2 %': dict(jit=.02), 'wander .5 %': dict(walk=.005), 'wander 1 %': dict(walk=.01), 'noise -26': dict(noise=-26), 'noise -20': dict(noise=-20), 'noise -14': dict(noise=-14), 'noise -14 beats': dict(noise=-14, beat=1.), 'noise -20 jitter .5 %': dict(noise=-20, jit=.005)}; F = (90, 110, 130, 170, 200, 230, 260); print('depth, dB, at 0.1-1 / 1-2.5 / 2.5-5 kHz, for the pitch', F)
        for n, a in C.items(): print('%-22s' % n, ' | '.join('%5.1f %5.1f %5.1f' % tuple(np.median(D(many(pool.map(_made, [dict(a, f0=f, seed=s) for s in (0, 1)]), f < 150, pool)), 0)[:3]) for f in F), flush=True)
    else:
        out, sex = sys.argv[1:3]; O = dict(np.load(out)) if os.path.exists(out) else {}
        for a in sys.argv[3:]:
            n, g = a.split('=', 1); O[n] = R = many(sorted(glob.glob(g)), sex == 'm', pool); d = D(R); e = DN(R); q = R[:, COL.index('loud')] > -10; print('%-12s' % n, len(R), 'windows; pitch %.0f' % np.median(R[:, 12]), '| depth', *('%.1f' % v for v in np.median(d[q], 0)), '| without the noise of the recording', *('%.1f' % v for v in np.nanmedian(e[q], 0)), '| noise under the voice, dB', *('%.0f' % v for v in np.nanmedian(db(R[q][:, :4]) - db(R[q][:, 8:12]), 0)), flush=True)
        np.savez_compressed(out, **O)
