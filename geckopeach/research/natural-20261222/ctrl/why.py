"""Where new sentences fail: network sound against the recording, for each phone.  python3 why.py <data.pkl> <folder> [<folder> ...]
For each folder: loss, level error (dB, signed), movement (speed of the 40-band spectrum over 20 ms, ours / real), spread of the band levels inside the class (ours / real; under 1 = too average), for phone classes; then the worst phones."""
import sys, glob, os, pickle, collections
from net import *
from cdata import V as VOW, MA
from wavloss import D, L, cls
import soundfile as sf
from scipy.signal import resample_poly
g = jax.jit(lambda x, f: 10 * jnp.log10(jnp.abs(jnp.fft.rfft(jnp.pad(x, (256, 512))[jnp.arange(L // 160)[:, None] * 160 + jnp.arange(512)] * jnp.hanning(512))) ** 2 / 192 @ S.BANK[1][:, :].T + f)[:, ::1])
def load(i, w):
    d = D[i]; n = len(d['x']); y, fs = sf.read(w); y = resample_poly(y, 16000, fs) if fs != 16000 else y; y = np.pad(y[:n], (0, L - len(y[:n]))); x = np.pad(d['x'], (0, L - n)); a = np.convolve(d['x'] ** 2, np.ones(400), 'same'); m = np.pad(a > a.max() * 10 ** -2.5, (0, L - n)); y = y * np.sqrt((x[m] ** 2).sum() / ((y[m] ** 2).sum() + 1e-9)); K = n // 160 - 1; f = 10 ** (float(g(x.astype(np.float32), 1e-9).max()) / 10 - 5.5); return [np.asarray(g(v.astype(np.float32), f))[:K] for v in (x, y)], K
for p in sys.argv[2:]:
    R = collections.defaultdict(list); Ph = collections.defaultdict(list)
    for w in sorted(glob.glob(p + '/*.wav')):
        i = os.path.basename(w)[:-4]; (a, b), K = load(i, w); T0 = np.array([q[1][0] for q in D[i]['al']]); z = np.clip(np.searchsorted(T0, np.arange(K) * .01, side='right') - 1, 0, None); mv = lambda q: np.abs(np.r_[q[2:], q[-2:]] - q).mean(1); ma, mb = mv(a), mv(b)
        for k in range(K): s = D[i]['al'][z[k]][0]; r = (np.abs(a[k] - b[k]).mean(), (b[k] - a[k]).mean(), ma[k], mb[k], a[k], b[k]); R[cls(s)].append(r); Ph[s].append(r)
    print(p[-40:]); f = lambda v: (len(v), np.mean([q[0] for q in v]), np.mean([q[1] for q in v]), np.mean([q[3] for q in v]) / np.mean([q[2] for q in v]), np.std([q[5] for q in v], 0).mean() / np.std([q[4] for q in v], 0).mean())
    for k, v in sorted(R.items(), key=lambda q: -len(q[1])): print('  %-6s frames %4d  error %.1f dB  level %+.1f dB  movement %.2f  spread %.2f' % (k, *f(v)))
    print('  worst phones:', ', '.join('%s %.1f (%+.1f)' % (k, f(v)[1], f(v)[2]) for k, v in sorted(Ph.items(), key=lambda q: -np.mean([r[0] for r in q[1]])) if len(v) > 40)[:300])
