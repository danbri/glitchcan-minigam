"""One voice against the recordings of the same person and sentences, direct measures, paired bootstrap over the sentences; in SD of people (z), largest first. Also the level of the quiet frames.
  python3 compare.py <folder> <folder of recordings>"""
import sys, json, glob, os, numpy as np, soundfile as sf, direct as D, limits as L
J = json.load(open(D.H + '/limits.json'))['measures']; a, b = (D.folder(d) for d in sys.argv[1:3]); I = sorted(set(a) & set(b)); g = np.random.default_rng(0)
def z(I): f = D.pitch([b[i] for i in I]); u, v = (D.measure([q[i] for i in I]) for q in (a, b)); return np.array([[u[n], v[n], (L.tr(n, u[n]) - L.tr(n, v[n])) / J[n]['sd']] for n in D.NAMES])   # not corrected for the pitch: the same person
m = z(I); B = np.array([z([I[k] for k in g.integers(len(I), size=len(I))])[:, 2] for _ in range(300)]).std(0)
for k in np.argsort(-np.abs(m[:, 2])): print('%-7s voice %6.2f  person %6.2f   difference %+.1f +- %.1f SD of people' % (D.NAMES[k], m[k, 0], m[k, 1], m[k, 2], B[k]))
def floor(p): x = D.prep(*sf.read(p)); e = D.db(np.convolve(x ** 2, np.ones(400) / 400, 'same')[::80]); return np.percentile(e, 95) - np.percentile(e[20:-20], 3)
for n, d in zip(('voice', 'person'), sys.argv[1:3]): q = np.array([floor(f'{d}/{i}.wav') for i in I]); print('quietest frames under the loud ones, %s: %.1f +- %.1f dB' % (n, q.mean(), q.std() / len(q) ** .5))
