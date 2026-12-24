"""The measures of README.md, section 1, from the sound only (no phone labels), the same for people and machines.
  python3 waver.py [--json out.json] [--ref dir,dir,...] <folder or wav> ...      one line for each folder: mean +- SE over the files; with --ref also (mean - mean of the readers) / SD of the readers' sentences
functions: periods(x) -> voiced stretches [[t, T, level, r low, r high], ...];  measure(x) -> dict or None;  tracks(x) for pictures"""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, glob, json, numpy as np, soundfile as sf, parselmouth
from scipy.signal import resample_poly, butter, sosfiltfilt
from math import gcd
FS = 16000; U = 4; DT = .005
LOW = butter(3, [70, 1500], 'bandpass', fs=FS, output='sos'); HIGH = butter(3, [1500, 5000], 'bandpass', fs=FS, output='sos'); LOUD = butter(3, [300, 3000], 'bandpass', fs=FS, output='sos')
def load(f):
    x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; g = gcd(fs, FS); x = resample_poly(x, FS // g, fs // g) if fs != FS else x
    return x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .05
def match(y, a, w, L):
    s = y[a:a + w]; c = np.array([s @ y[a + l:a + l + w] / np.sqrt((s @ s) * (y[a + l:a + l + w] @ y[a + l:a + l + w]) + 1e-15) for l in L]); j = int(c.argmax())
    if not 0 < j < len(L) - 1: return None
    p, q, r = c[j - 1:j + 2]; return L[j] + .5 * (p - r) / (p - 2 * q + r), q
def pulses(x):
    s = parselmouth.Sound(x, FS); f = s.to_pitch_ac(.01, 50, pitch_ceiling=350).selected_array['frequency']; f = f[f > 0]
    if len(f) < 10: return np.zeros(0), 100.
    m = np.median(f); q = s.to_pitch_cc(.005, max(45, .5 * m), pitch_ceiling=2. * m); pp = parselmouth.praat.call([s, q], 'To PointProcess (cc)'); n = parselmouth.praat.call(pp, 'Get number of points')
    return np.array([parselmouth.praat.call(pp, 'Get time from index', i + 1) for i in range(n)]), m
def periods(x, least=.2, few=9):
    """Each period: the lag of the best agreement of the wave round two pulses (finer than one sample). A stretch ends where the agreement is under 0.5 or the pulses stop."""
    g, m = pulses(x); y = resample_poly(sosfiltfilt(LOW, x), U, 1); h = sosfiltfilt(HIGH, x); fs = FS * U; R = []; run = []
    for k in range(len(g) - 1):
        T0 = g[k + 1] - g[k]; ok = False
        if T0 < 2. / m:
            T = T0 * fs; w = int(T * .8); a = int(round(g[k] * fs - .4 * T)); L = np.arange(int(T * .8), int(T * 1.2) + 2)
            if a >= 0 and a + w + L[-1] < len(y):
                q = match(y, a, w, L)
                if q and q[1] > .5:
                    T1 = q[0] / fs; b = int((g[k] - .5 * T1) * FS); n = int(round(T1 * FS)); u, v = h[max(b, 0):b + n], h[b + n:b + 2 * n]; z = min(len(u), len(v))
                    lv = 10 * np.log10(np.mean(x[max(b, 0):b + 2 * n] ** 2) + 1e-12); rh = float(u[:z] @ v[:z] / np.sqrt((u[:z] @ u[:z]) * (v[:z] @ v[:z]) + 1e-15)); run.append((g[k] + T1 / 2, T1, lv, q[1], rh)); ok = True
        if not ok:
            if len(run) >= few: R.append(np.array(run))
            run = []
    if len(run) >= few: R.append(np.array(run))
    return [r for r in R if r[-1, 0] - r[0, 0] >= least], m
def smooth(y, s):
    """Straight line with a Gaussian weight (SD s seconds) at each place: no error at the ends. y: steps x values"""
    n = len(y); t = np.arange(n) * DT; d = t[None] - t[:, None]; w = np.exp(-.5 * (d / s) ** 2); s0, s1, s2 = w.sum(1), (w * d).sum(1), (w * d * d).sum(1); k = (w * (s2[:, None] - s1[:, None] * d)) / (s0 * s2 - s1 ** 2 + 1e-20)[:, None]; return k @ y
def spectra(x, r):
    """Level of 24 mel bands (100 Hz to 5 kHz) over two periods round each pulse, dB, its mean removed"""
    from numpy.fft import rfft
    N = 1024; f = np.arange(N // 2 + 1) * FS / N; mel = lambda v: 2595 * np.log10(1 + v / 700); e = np.linspace(mel(100), mel(5000), 26); B = np.maximum(0, 1 - np.abs(mel(f)[None] - e[1:-1, None]) / (e[1] - e[0])); o = []
    for t, T, *_ in r:
        n = int(round(2 * T * FS)); a = int(t * FS - n / 2); s = np.zeros(n); i = np.arange(max(a, 0), min(a + n, len(x))); s[i - a] = x[i]; p = np.abs(rfft(s * np.hanning(n), N)) ** 2; o.append(10 * np.log10(B @ p / n + 1e-9))
    o = np.array(o); return o - o.mean(1, keepdims=True)
def parts(t, l):
    """Vowel parts of a stretch: level (300 to 3000 Hz) under 8 dB below the highest place within 0.12 s, 60 ms or longer"""
    top = np.array([l[np.abs(t - q) < .12].max() for q in t]); ok = l > top - 8; a = np.flatnonzero(np.diff(np.r_[0, ok, 0].astype(int))); return [(i, j) for i, j in zip(a[::2], a[1::2]) if (j - i) * DT >= .06]
def tracks(x):
    R, m = periods(x); z = sosfiltfilt(LOUD, x); e = np.convolve(z ** 2, np.hanning(320) / 160, 'same'); snd = parselmouth.Sound(x, FS); F = snd.to_formant_burg(DT, 5, 5000, .0125, 50); O = []
    for r in R:
        t = np.arange(r[0, 0], r[-1, 0], DT); st = np.interp(t, r[:, 0], -12 * np.log2(r[:, 1] * 100)); lv = np.interp(t, r[:, 0], r[:, 2]); S = spectra(x, r); S = np.stack([np.interp(t, r[:, 0], S[:, k]) for k in range(S.shape[1])], 1)
        fm = np.array([[F.get_value_at_time(k, q) for k in (1, 2, 3)] for q in t]); l = 10 * np.log10(e[np.minimum(len(e) - 1, (t * FS).astype(int))] + 1e-12); O.append(dict(r=r, t=t, st=st, lv=lv, S=S, fm=fm, parts=parts(t, l)))
    return O, m
KEYS = 'slow quick inner jit jumps loud env form rlow rhigh rmod'.split()
def det(l):
    n = len(l); o = np.zeros(n)
    for k in range(n): a = max(0, min(k - 5, n - 11)); z = np.arange(a, min(a + 11, n)); o[k] = l[k] - np.polyval(np.polyfit(z - k, l[z], 2), 0)
    return o
def measure(x):
    O, m = tracks(x)
    if not O: return None
    q = {k: [] for k in KEYS}; sec = 0
    for o in O:
        y = smooth(o['st'], .009); mid = smooth(o['st'], .022); lo = smooth(o['st'], .066); q['slow'] += list((mid - lo) ** 2); q['quick'] += list((y - mid) ** 2); n = 10; q['inner'] += list(((y - lo) ** 2)[n:-n]); r = o['r']; sec += o['t'][-1] - o['t'][0]
        if len(r) >= 14: q['jit'] += list(np.minimum(np.abs(det(np.log(r[:, 1])))[3:-3] * 100, 10))
        w = 15; med = np.array([np.median(y[max(0, k - w):k + w + 1]) for k in range(len(y))]); a = np.abs(y - med) > 1.5; a[:4] = a[-4:] = False; q['jumps'].append(int((np.diff(a.astype(int)) > 0).sum()))
        for i, j in o['parts']:
            q['loud'] += list((smooth(o['lv'][i:j], .007) - smooth(o['lv'][i:j], .033)) ** 2); S = o['S'][i:j]; q['env'] += list(((smooth(S, .0045) - smooth(S, .027)) ** 2).mean(1)); f = 100 * np.log(o['fm'][i:j])
            if np.isfinite(f).all(): d = np.abs(smooth(f, .0045) - smooth(f, .027)); q['form'] += list(np.minimum(d, 15).mean(1))
        k = np.zeros(len(r), bool)
        for i, j in o['parts']: k |= (r[:, 0] >= o['t'][i]) & (r[:, 0] <= o['t'][j - 1])
        q['rlow'] += list(r[k, 3]); q['rhigh'] += list(r[k, 4])
    rms = lambda v: float(np.sqrt(np.mean(v))) if len(v) else np.nan
    return dict(f0=m, slow=rms(q['slow']), quick=rms(q['quick']), inner=rms(q['inner']), jit=float(np.mean(q['jit'])) if q['jit'] else np.nan, jumps=sum(q['jumps']) / sec, loud=rms(q['loud']), env=rms(q['env']), form=float(np.mean(q['form'])) if q['form'] else np.nan, rlow=float(np.mean(q['rlow'])), rhigh=float(np.mean(q['rhigh'])), rmod=float(np.std(q['rhigh'])), sec=sec)
def folder(d): return {f: measure(load(f)) for f in (sorted(glob.glob(d + '/*.wav')) if os.path.isdir(d) else [d])}
if __name__ == '__main__':
    a = sys.argv[1:]; js = ref = None
    if '--json' in a: i = a.index('--json'); js = a[i + 1]; del a[i:i + 2]
    if '--ref' in a: i = a.index('--ref'); ref = a[i + 1].split(','); del a[i:i + 2]
    K = ['f0'] + KEYS; V = lambda M: np.array([[m[k] for k in K] for m in M.values() if m]); print('%-22s %3s ' % ('', 'n') + ' '.join('%12s' % k for k in K)); C = os.path.expanduser('/tmp/waver-ref.json'); X = None
    if ref:
        R = json.load(open(C)) if os.path.exists(C) else {}
        for d in ref:
            if d not in R: R[d] = {f: v for f, v in folder(d).items()}
        json.dump(R, open(C, 'w')); X = np.concatenate([V(R[d]) for d in ref]); mu, sd = np.nanmean(X, 0), np.nanstd(X, 0)
    out = {}
    for d in a:
        M = folder(d); out[d] = M; v = V(M); m = np.nanmean(v, 0); s = np.nanstd(v, 0, ddof=1) / len(v) ** .5 if len(v) > 1 else 0 * m; print('%-22s %3d ' % (d.rstrip('/')[-22:], len(v)) + ' '.join('%6.2f+-%4.2f' % p for p in zip(m, s)), flush=True)
        if ref: print('%-22s %3s ' % ('   against readers', '') + ' '.join('%12s' % ('%+.1f' % z) for z in (m - mu) / sd), flush=True)
    if js: json.dump(out, open(js, 'w'), indent=0)
