"""data.pkl with the closure instants moved to the measured periods (pros/jitter.py refine) and the two pitch features computed again.  python3 refdata.py <in.pkl> <out.pkl>"""
import sys, os, pickle, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)) + '/../pros', os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts']
from jitter import refine
def lnf(g, n): t = np.arange(n) * .01; f = np.interp(t, (g[1:] + g[:-1]) / 2, 1 / np.diff(g)); g_ = np.convolve(np.pad(f, 3, 'edge'), np.hanning(9)[1:-1] / np.hanning(9).sum(), 'valid'); lf = np.log(g_ / 120) / .25; return lf, np.gradient(lf) * 5
D = pickle.load(open(sys.argv[1], 'rb')); big, new, mv = [], [], []; bad = []
for i, d in D.items():
    g, v = np.asarray(d['gci'], float), d['vo']; n = len(d['idx']); a = lnf(g, n); assert np.abs(a[0] - d['flt'][:, 12]).max() < 1e-4 and np.abs(a[1] - d['flt'][:, 13]).max() < 1e-3, i
    try: h = refine(d['x'].astype(float), g, v)
    except Exception as e: bad.append((i, str(e)[:40])); h = g
    if np.diff(h).min() < .002 or not np.isfinite(h).all(): bad.append((i, 'order')); h = g
    k = (v[:-1] > 0) & (v[1:] > 0); k = k[1:] & k[:-1]; big += list(np.abs(np.diff(np.log(np.diff(g))))[k]); new += list(np.abs(np.diff(np.log(np.diff(h))))[k]); mv += list(np.abs(h - g)[v > 0])
    f = d['flt'].copy(); f[:, 12], f[:, 13] = lnf(h, n); D[i] = {**d, 'gci': h, 'flt': f}
big, new, mv = map(np.array, (big, new, mv)); print(len(D), 'sentences; steps between neighbouring periods over 10 %%: %.1f %% -> %.1f %%; median step %.2f %% -> %.2f %%; instants moved by median %.2f ms, p95 %.2f ms; kept old: %s' % ((big > .1).mean() * 100, (new > .1).mean() * 100, np.median(big) * 100, np.median(new) * 100, np.median(mv) * 1e3, np.percentile(mv, 95) * 1e3, bad)); pickle.dump(D, open(sys.argv[2], 'wb'))
