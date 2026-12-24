"""As cellcheck.py, but for sounds from text (join/say.mjs, 48 kHz, pulses in info.json): shape over the period of the regular and the irregular part, dB against the mean regular part of the band; no pair, the recordings of V next to it.  python3 celltext.py <folder> ...   (LAG = delay of the page filters, found where the peak of a0 is at the closure, as at recorded times)"""
import sys, os, json; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_ + '/../r3net', H_ + '/../ctrl', H_ + '/../pros']
from net3 import *; import soundfile as sf; from scipy.signal import resample_poly; from jitter import refine
f = jax.jit(cells); T = 56000; N = 500
def show(n, z): m = z.mean(0); [print('%-12s %4d-%4d' % (n, *CB[b]), ' '.join('%+5.1f' % v for v in m[0, b]), '|', ' '.join('%+5.1f' % v for v in m[1, b])) for b in range(5)]
print('columns: 0-.1, .1-.3, .3-.6, .6-.9, .9-1 of the period; regular | irregular')
for p in sys.argv[1:]:
    I = json.load(open(p + '/info.json')); o = []
    for i, r in I.items():
        y, fs = sf.read(f'{p}/{i}.wav'); y = resample_poly(y, 16000, fs)[:T]; g = np.array(r['gci']) + float(os.environ.get('LAG', .0055)); g = g[(g > .001) & (g < len(y) / 16000 - .03)][:N - 5]; g = refine(y, g, np.ones(len(g))); T0 = [a[1] for a in r['phones']]; P = [a[0] in VOICED for a in r['phones']]; st = np.abs(np.diff(np.log(np.diff(g)))); q = np.zeros(N, np.float32)
        for k in range(2, len(g) - 4): q[k] = P[max(0, np.searchsorted(T0, g[k], side='right') - 1)] and P[max(0, np.searchsorted(T0, g[k] + .03, side='right') - 1)] and P[max(0, np.searchsorted(T0, g[k] - .02, side='right') - 1)] and st[k - 2:k + 2].max() < .06
        if q.sum() < 20: continue
        E = np.asarray(f(jnp.asarray(np.pad(y, (0, T))[:T], jnp.float32), np.r_[g, g[-1] + .008 * np.arange(1, N - len(g) + 1)].astype(np.float32)[:N], q))[:, q > 0].mean(1); o.append(E - E[:1].mean(2, keepdims=True))
    show('/'.join(p.split('/')[-1:]) + ' n=%d' % len(o), np.array(o))
