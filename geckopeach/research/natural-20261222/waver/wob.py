"""Second measure, chosen after the first look at the pictures: does the pitch go up AND down again and again?   python3 wob.py <folder> ...
In each window of 0.3 s inside a voiced stretch: the way that the smoothed pitch (Gaussian, SD 9 ms) goes, less two times its range. An accent (up, down) or a glide gives 0; a waver gives more. Turns under 0.2 semitones do not count.
wob: mean over all windows, semitones; bad: share of the windows over 1 semitone; turns: changes of direction (0.3 semitones or more) for each second. The same for the level (dB, turns under 1 dB do not count) as lwob."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import waver as W, numpy as np
def corners(y, h):
    """the places where the line turns, with a play of h (hysteresis)"""
    o = [0]; d = 0; e = 0
    for k in range(1, len(y)):
        if d >= 0 and y[k] >= y[e]: e = k; d = d or (1 if y[k] - y[o[0]] > h else 0)
        elif d <= 0 and y[k] <= y[e]: e = k; d = d or (-1 if y[o[0]] - y[k] > h else 0)
        elif d > 0 and y[e] - y[k] > h: o.append(e); d = -1; e = k
        elif d < 0 and y[k] - y[e] > h: o.append(e); d = 1; e = k
        elif d == 0 and abs(y[k] - y[0]) > h: d = 1 if y[k] > y[0] else -1; e = k
    return o + [len(y) - 1]
def excess(y, h, n=60):
    c = corners(y, h); z = np.interp(np.arange(len(y)), c, y[c]); o = []
    for a in range(0, max(1, len(y) - n + 1), 4): q = z[a:a + n]; o.append(max(0, np.abs(np.diff(q)).sum() - 2 * np.ptp(q)))
    return o, len(c) - 2
def measure(x):
    R, m = W.periods(x); P, L, T, s = [], [], 0, 0
    for r in R:
        t = np.arange(r[0, 0], r[-1, 0], W.DT)
        if len(t) < 50: continue
        y = W.smooth(np.interp(t, r[:, 0], -12 * np.log2(r[:, 1] * 100)), .009)[3:-3]; a, k = excess(y, .2); P += a; T += len(corners(y, .3)) - 2; s += len(y) * W.DT; L += excess(W.smooth(np.interp(t, r[:, 0], r[:, 2]), .009)[3:-3], 1.)[0]
    return dict(wob=np.mean(P), bad=np.mean(np.array(P) > 1), turns=T / s, lwob=np.mean(L), top=np.max(P), sec=s) if P else None
if __name__ == '__main__':
    print('%-26s %3s %s' % ('', 'n', ' '.join('%12s' % k for k in ('wob', 'bad', 'turns', 'lwob', 'top', 'sec'))))
    for d in sys.argv[1:]:
        F = W.glob.glob(d + '/*.wav') if os.path.isdir(d) else [d]; M = [q for q in (measure(W.load(f)) for f in sorted(F)) if q]; v = np.array([list(q.values()) for q in M]); print('%-26s %3d ' % (d.rstrip('/')[-26:], len(v)) + ' '.join('%6.2f+-%4.2f' % p for p in zip(v.mean(0), v.std(0, ddof=1) / len(v) ** .5 if len(v) > 1 else 0 * v[0])), flush=True)
