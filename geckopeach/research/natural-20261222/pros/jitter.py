"""Irregularity of the voice periods, finer than one sample: the length of each period is the lag of the best cross-correlation of the signal round two closure instants (parabola through the peak).
  python3 jitter.py [--true json] <wav> ...      functions: periods(x, g, v) -> runs of (t, T, r)"""
import sys, os, json, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../diff/scripts'); FS = 16000
from scipy.signal import resample_poly, butter, sosfiltfilt
SOS = butter(3, [70, 1500], 'bandpass', fs=FS, output='sos')
def periods(x, g, v, rmin=.85, U=4):
    """runs: list of arrays (time, period s, correlation) of periods that follow each other"""
    y = resample_poly(sosfiltfilt(SOS, x), U, 1); fs = FS * U; R = []; run = []
    for k in range(len(g) - 1):
        ok = False
        if v[k] and v[k + 1]:
            T = (g[k + 1] - g[k]) * fs; w = int(T * .8); a = int(round(g[k] * fs - .4 * T)); L = np.arange(int(T * .9), int(T * 1.1) + 2)
            if a >= 0 and a + w + L[-1] < len(y):
                s = y[a:a + w]; c = np.array([s @ y[a + l:a + l + w] / np.sqrt((s @ s) * (y[a + l:a + l + w] @ y[a + l:a + l + w]) + 1e-12) for l in L]); j = int(c.argmax())
                if 0 < j < len(L) - 1 and c[j] > rmin: p, q, r = c[j - 1:j + 2]; ok = True; run.append((g[k], (L[j] + .5 * (p - r) / (p - 2 * q + r)) / fs, q))
        if not ok:
            if len(run) >= 8: R.append(np.array(run))
            run = []
    if len(run) >= 8: R.append(np.array(run))
    return R
def stats(R):
    """relative numbers in %: jitter (mean |step| / mean), ppq5; covariance of the steps of ln T at lags 0..3; slow part"""
    d = [np.diff(np.log(r[:, 1])) for r in R]; D = np.concatenate(d); D = D - np.median(D); c0 = np.mean(np.clip(D, -.05, .05) ** 2); cv = [np.mean(np.concatenate([np.clip(q[:-l], -.05, .05) * np.clip(q[l:], -.05, .05) for q in d])) / c0 for l in (1, 2, 3)]
    pq = np.concatenate([np.log(r[2:-2, 1]) - np.mean([np.log(r[i:len(r) - 4 + i, 1]) for i in range(5)], 0) for r in R])
    return dict(n=len(D), jitter=100 * np.mean(np.abs(D)), jitter_med=100 * np.median(np.abs(D)), ppq5=100 * np.mean(np.abs(pq)), ppq5_med=100 * np.median(np.abs(pq)), sd_step=100 * c0 ** .5, ac1=cv[0], ac2=cv[1], ac3=cv[2])
def refine(x, g, v, a=.02, it=4):
    """The closure instants moved so that their distances agree with the measured periods (robust least squares; a = weight of the old place). Voiced periods without a measurement keep their neighbours' trend."""
    g = g.copy(); i = 0; n = len(g); M = {}
    for r in periods(x, g, v, rmin=.6): M.update({q[0]: (q[1], q[2]) for q in r})
    while i < n:
        if not v[i]: i += 1; continue
        j = i
        while j + 1 < n and v[j + 1]: j += 1
        m = j - i + 1
        if m >= 4:
            g0 = g[i:j + 1].copy(); T = np.array([M.get(q, (np.nan, 0))[0] for q in g0[:-1]]); w = np.array([M.get(q, (0, 0))[1] ** 4 for q in g0[:-1]]); h = np.isfinite(T)
            if h.sum() >= 3:
                T = np.where(h, T, np.interp(np.arange(m - 1), np.where(h)[0], T[h])); w = np.where(h, w, .1); u = np.ones(m); D = np.diff(np.eye(m), axis=0)
                
                for b in (a, 5 * a, 25 * a, 1e4):
                    u = np.ones(m)
                    for _ in range(it): W = b * u; A = D.T @ (w[:, None] * D) + np.diag(W); z = np.linalg.solve(A, D.T @ (w * T) + W * g0); e = np.abs(z - g0); u = 1 / np.maximum(1, e / (np.median(e) * 2 + 2e-5))
                    if max(e[0], e[-1]) < .0015 and np.diff(z).min() > .002: break
                g[i:j + 1] = z
        i = j + 1
    k = np.where(v > 0)[0]  # the pseudo periods between the runs: even again
    for p, q in zip(k[:-1], k[1:]):
        if q - p > 1: g[p:q + 1] = np.linspace(g[p], g[q], q - p + 1)
    return g
if __name__ == '__main__':
    import epochs as E
    for d in sys.argv[1:]:
        F = sorted(os.path.join(d, f) for f in os.listdir(d) if f.endswith('.wav')) if os.path.isdir(d) else [d]; R = []
        for f in F: x, fs = sf.read(f); x = resample_poly(x, 1, fs // FS) if fs != FS else x; g, v, _, _ = E.epochs(x); R += periods(x, g, v)
        print('%-26s' % d[-26:], ' '.join('%s %.3f' % q if q[0] != 'n' else 'n %d' % q[1] for q in stats(R).items()), flush=True)
