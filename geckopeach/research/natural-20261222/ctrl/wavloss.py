"""Our training loss of finished wav files against the recordings (level fitted), for each phone class.  python3 wavloss.py <data.pkl> <folder of wav> ...   Lower is better; same frames for all folders."""
import sys, pickle, glob, os
from net import *
from cdata import V as VOW, MA
import soundfile as sf
from scipy.signal import resample_poly
D = pickle.load(open(sys.argv[1] if sys.argv[1].endswith('.pkl') else sys.argv[2], 'rb')); cls = lambda p: 'sil' if p == '_' else 'vowel' if p in VOW else next(k for k, q in MA.items() if p in q.split()); L = 60000; f = jax.jit(lambda x, y: (lambda fl: [jnp.mean(jnp.sqrt((u - v) ** 2 + 1), 1) for u, v in zip(lms(x, fl), lms(y, fl))])(melfloor(x, 1)))
def one(i, y):
    d = D[i]; n = len(d['x']); x = np.pad(d['x'], (0, L - n)); y = np.pad(y[:n], (0, max(0, L - len(y[:n])))).astype(np.float32); best = None
    a = np.convolve(d['x'] ** 2, np.ones(400), 'same'); m = np.pad(a > a.max() * 10 ** -2.5, (0, L - n)); y = y * np.sqrt((x[m] ** 2).sum() / ((y[m] ** 2).sum() + 1e-9)); r = f(jnp.asarray(x), jnp.asarray(y)); K = n // 160 - 1
    e = sum(np.asarray(q)[:len(q) // (160 // h) * (160 // h)].reshape(-1, 160 // h).mean(1)[:K] for q, (_, _, h) in zip(r, S.RES)) / 4; T0 = np.array([a[1][0] for a in d['al']]); c = np.array([cls(a[0]) for a in d['al']])[np.clip(np.searchsorted(T0, np.arange(K) * .01, side='right') - 1, 0, None)]; return e, c
if __name__ == '__main__':
    for p in sys.argv[2:]:
        E, C = [], []; s = []
        for w in sorted(glob.glob(p + '/*.wav')):
            i = os.path.basename(w)[:-4]
            if i not in D: continue
            y, fs = sf.read(w); y = resample_poly(y, 16000, fs) if fs != 16000 else y; e, c = one(i, y); E.append(e); C.append(c); s.append(e.mean())
        E, C = np.concatenate(E), np.concatenate(C); print('%-40s n %d  all %.3f +- %.3f ' % (p[-40:], len(s), np.mean(s), np.std(s) / len(s) ** .5), ' '.join('%s %.2f' % (k, E[C == k].mean()) for k in ('vowel', 'stop', 'fric', 'affr', 'nas', 'gli', 'lat', 'rho', 'sil')), flush=True)
