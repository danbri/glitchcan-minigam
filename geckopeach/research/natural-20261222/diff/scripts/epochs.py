"""Closure instants of the glottis (one per period) from a 16 kHz signal: YIN f0, linear-prediction residual, dynamic programming over
its peaks in each voiced run. Gaps without voicing get pseudo periods at the interpolated f0. Used the same way on recordings and on engine renders."""
import numpy as np
from scipy.signal import lfilter, find_peaks
from scipy.linalg import solve_toeplitz

FS = 16000


def yin(x, fs=FS, hop=.01, fmin=60, fmax=300, thr=.2, top=.5):
    w, tmin, tmax = int(.03 * fs), int(fs / fmax), int(fs / fmin)
    n = int(len(x) / fs / hop)
    xp = np.pad(x, (w, w + tmax + 1))
    out = np.zeros(n)
    e = np.array([np.sqrt(np.mean(xp[w + int(i * hop * fs) - w // 2:][:w] ** 2) + 1e-12) for i in range(n)])
    for i in range(n):
        if e[i] < e.max() * 10 ** (-40 / 20):
            continue
        s = xp[w + int(i * hop * fs) - w // 2:][:w + tmax]
        d = np.array([np.sum((s[:w] - s[k:k + w]) ** 2) for k in range(tmax + 1)])
        cm = np.r_[1, d[1:] * np.arange(1, tmax + 1) / np.maximum(np.cumsum(d[1:]), 1e-12)]
        lim = max(thr, cm[tmin:tmax].min() + .1)  # first dip near the deepest one; accepted up to `top`
        k = next((k for k in range(tmin, tmax) if cm[k] < lim and cm[k] <= cm[k + 1]), None)
        if k and cm[k] > top: k = None
        if k:
            a, b, c = cm[k - 1], cm[k], cm[k + 1]
            out[i] = fs / (k + .5 * (a - c) / (a - 2 * b + c + 1e-12))
    # remove runs under 40 ms and octave jumps
    v = out > 0
    med = np.median(out[v])
    out[(out > 1.75 * med) | (out < .5 * med)] = 0
    v = out > 0; i = 0
    while i < n:
        j = i
        while j < n and v[j] == v[i]: j += 1
        if v[i] and j - i < 4: out[i:j] = 0
        i = j
    return out


def residual(x, order=18, win=400, hop=80):
    x = np.append(x[0], x[1:] - .97 * x[:-1])
    y = np.zeros(len(x)); W = np.hanning(win)
    for s in range(0, len(x) - win, hop):
        f = x[s:s + win] * W
        r = np.correlate(f, f, 'full')[win - 1:win + order]
        if r[0] < 1e-9: continue
        r[0] *= 1.0001
        a = solve_toeplitz(r[:order], r[1:order + 1])
        e = lfilter(np.r_[1, -a], 1, f)
        y[s:s + win] += e / np.sqrt(r[0] / win + 1e-12) * 1.0
    return y


def epochs(x, sgn=None):
    """sgn: the polarity of the recording (1 or -1); None = found from the skew of the residual"""
    f0 = yin(x)
    r = residual(x)
    v = f0 > 0
    t = np.arange(len(f0)) * .01
    f = np.interp(t, t[v], f0[v])
    # polarity: glottal closure gives the larger peaks
    m = np.repeat(v, 160)[:len(r)]; m = np.pad(m, (0, len(r) - len(m)))
    sgn = sgn or np.sign(np.mean((r * m) ** 3)); r = r * sgn
    ep = []
    i = 0
    while i < len(v):
        if not v[i]: i += 1; continue
        j = i
        while j < len(v) and v[j]: j += 1
        a, b = int((i * .01 - .012) * FS), int(((j - 1) * .01 + .012) * FS)
        a = max(a, 0); b = min(b, len(r))
        pk, _ = find_peaks(r[a:b], distance=8)
        pk = pk + a; h = r[pk]; keep = h > 0; pk, h = pk[keep], h[keep]
        if len(pk) > 2:
            hn = np.array([h[k] / (np.max(h[np.abs(pk - pk[k]) < 160]) + 1e-9) for k in range(len(pk))])
            T = FS / np.interp(pk / FS, t, f)
            cost = np.full(len(pk), 1e9); prev = np.full(len(pk), -1)
            for k in range(len(pk)):
                if pk[k] - a < 1.3 * T[k]: cost[k] = -hn[k] + .2 * (pk[k] - a) / T[k]
                for q in range(k - 1, -1, -1):
                    dT = (pk[k] - pk[q]) / T[k]
                    if dT > 1.6: break
                    if dT < .6: continue
                    s = cost[q] - hn[k] + 6 * np.log(dT) ** 2
                    if s < cost[k]: cost[k], prev[k] = s, q
            end = [k for k in range(len(pk)) if b - pk[k] < 1.5 * T[k]]
            k = min(end, key=lambda k: cost[k]) if end else int(np.argmin(cost))
            run = []
            while k >= 0: run.append(pk[k] / FS); k = prev[k]
            ep.append(run[::-1])
        i = j
    dur = len(x) / FS
    g, vo = [], []
    def fill(a, b):  # pseudo periods strictly between a and b
        n = max(1, int(round((b - a) * np.interp((a + b) / 2, t, f))))
        for q in range(1, n): g.append(a + (b - a) * q / n); vo.append(0)
    last = -.02; g.append(last); vo.append(0)
    for run in ep:
        run = [q for q in run if q > last + .003]
        if not run: continue
        fill(last, run[0])
        g += run; vo += [1] * len(run); last = run[-1]
    fill(last, dur + .02); g.append(dur + .02); vo.append(0)
    return np.array(g), np.array(vo), f0, int(sgn)


if __name__ == '__main__':
    import sys, soundfile as sf
    for p in sys.argv[1:]:
        x, fs = sf.read(p)
        g, v, f0, s = epochs(x)
        d = np.diff(g)[(v[1:] & v[:-1]) > 0]
        k = np.abs(np.diff(np.log(d)))
        print(p[-14:], 'periods', len(g), 'voiced', v.sum(), 'polarity', s, 'median f0 %.1f' % (1 / np.median(d)), 'mean relative step of the period %.3f' % k.mean())
