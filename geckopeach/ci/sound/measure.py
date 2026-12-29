"""Numbers of a network against the recordings, at the recorded times and pitch, without a claim that a number means natural: distances of ../../research/natural-20261222/plansound/damage.py on the 20 sentences of set V of bdl.
  python3 measure.py <ema.pkl> <out.json>      bdl = the network speaks as bdl himself (his tube); man3 = as the voice of the page (mix of g4four/voices.json), another voice, so its level distance cannot be zero
 level = colour in 20 ms, dB; beat = form of the loudness inside 20 ms; border = only our 10 ms on each side of a border of two sounds in the recording. All: distance minus the same distance of the recording with other noise.
 Two numbers of bdl say what "level" alone cannot say (attack.py, HEAR.md section 7): colour = level after each sound got the loudness of the recording in 20 ms, so loudness alone cannot make it better. breath = energy of the irregular over the regular part of the voice, 100 Hz to 1 kHz, minus that of the recording: a whisper with the right level has about +18 dB."""
import json, os, pickle, sys
from concurrent.futures import ThreadPoolExecutor
W0 = '/home/user/wt-diff-dl/'; os.makedirs(W0 + 'signal', exist_ok=True)
if not os.path.exists(W0 + 'signal/data-rel2.pkl'): pickle.dump({}, open(W0 + 'signal/data-rel2.pkl', 'wb'))  # lack.py opens it when it is imported
H = H0 = os.path.dirname(os.path.abspath(__file__)); R = H + '/../../research/natural-20261222'; sys.path[:0] = [R + '/plansound', R + '/speakers']
import lack as L
from mnet import *
from mdata import mdata
sys.path.insert(0, H0); from hear import hearing, norm, picture
import numpy as np
q = pickle.load(open(sys.argv[1], 'rb')); Q = jax.tree.map(jnp.asarray, q['SH']); D, _, va, _ = mdata(['bdl']); VO = json.load(open(R + '/g4four/voices.json'))['man']; T = 480; O = {}; pool = ThreadPoolExecutor(4); F = {}; MORE = {}
def ref(i):
    d = D[i]; x = L.sosfiltfilt(L.lp, d['x'].astype(float)); n = len(x); G = d['gci']; v = d['vo'] > 0; wn = np.sin(np.pi * (np.arange(320) + .5) / 320); rng = np.random.default_rng(0); xr, xi = L.split(x, G, v); _, w0 = L.voiced(x, x, G, v, 'x', 'x'); u = np.zeros(n)
    for a in range(0, n - 320, 160): Z = np.fft.rfft(x[a:a + 320] * wn); u[a:a + 320] += np.fft.irfft(np.abs(Z) * np.exp(2j * np.pi * rng.random(161))) * wn
    fl = (xr + np.roll(xi, int(np.median(np.diff(G)) * L.FS))) * w0 + u * (1 - w0); fx = L.feat(x); bo = L.mask(n, [a[1][0] for a in d['al']][1:], .010); return x, fx, bo, np.array([L.dist(L.feat(fl), fx), L.dist(L.feat(x * (1 - bo) + fl * bo), fx)])
LOW = L.butter(4, (100, 1000), 'band', fs=16000, output='sos')
def loud(y, x): e, f = (np.convolve(v ** 2, L.H20, 'same') for v in (x, y)); return y * np.sqrt(np.clip(e / (f + e.max() * 1e-7), 0, 1e4))
def breath(x, d): r, i = L.split(x, d['gci'], d['vo'] > 0); m = np.abs(i) > 0; return 10 * np.log10((L.sosfiltfilt(LOW, i)[m] ** 2).sum() / (L.sosfiltfilt(LOW, r)[m] ** 2).sum())
ME = [float(s == 'bdl') for s in q['spk']]; HEAR = 'ha' in q['SH']['net']; Z = norm(); ids = [i for i in va['bdl'] if len(D[i]['idx']) <= T]; NEXT = dict(zip(ids, ids[1:] + ids[:1]))
# the arm hear: 'wrong' = the network gets the picture of ANOTHER sentence. If this number is not much worse, the network does not listen. man3 is left out: he would hear the picture of another man
for name, mix, sec in (('bdl', ME, SECT['bdl']), ('wrong', ME, SECT['bdl']) if HEAR else ('man3', VO['mix'], VO['sections'])):
    c = tube(sec); SH = fold(Q, mix); f = jax.jit(lambda i, l, p, m, g, rel: engine3(c, net(hearing(SH['net'], m) if HEAR else SH['net'], i, l, p)[0], SH['g'], g, [jax.random.PRNGKey(99)], False, rel)[0][0])
    def pic(i): m = picture(D[i], Z); return m[np.minimum(np.arange(T), len(m) - 1)]
    def one(i):
        d = D[i]; n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); g = d['gci']; g = g[g > .001]; N = 1300; g = np.append(g, g[-1] + .008 * np.arange(1, N - len(g) + 1)).astype(np.float32); y = np.asarray(f(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None], pic(i if name != 'wrong' else NEXT[i])[None], g, relpad([[a, r, 1e3, v, h, stopof(d, a)] for a, r, v, h in d['rel']])))[:int(d['dur'] * 16000)]
        if i not in F: F[i] = ref(i)
        if not np.isfinite(y).all(): print('NOT FINITE', name, i); return np.full((2, 2), np.nan)
        x, fx, bo, fl = F[i]; p = f'/tmp/measure-{name}-{i}.wav'; L.sf.write(p, np.clip(y, -1, 1), 16000); y, _ = L.load(p, x); os.remove(p)
        if name == 'bdl': MORE[i] = L.dist(L.feat(loud(y, x)), fx)[0] - fl[0, 0], breath(y, d) - breath(x, d)
        return np.array([L.dist(L.feat(y), fx), L.dist(L.feat(x * (1 - bo) + y * bo), fx)]) - fl
    r = np.array(list(pool.map(one, ids))); good = np.isfinite(r).all((1, 2)); O[f'{name}_sentences_missing'] = int((~good).sum()); r = r[good]; m, s = r.mean(0), r.std(0, ddof=1) / len(r) ** .5
    for a, k in enumerate(('', 'border_')):
        for b, e in enumerate(('level_dB', 'beat')): O[f'{name}_{k}{e}'] = round(float(m[a, b]), 4); O[f'{name}_{k}{e}_se'] = round(float(s[a, b]), 4)
M2 = np.array([MORE[i] for i in ids if i in MORE]).reshape(-1, 2); O.update({f'bdl_{k}_dB{e}': round(float(v), 4) for j, k in enumerate(('colour', 'breath')) for e, v in (('', M2[:, j].mean()), ('_se', M2[:, j].std(ddof=1) / len(M2) ** .5))} if len(M2) > 1 else {}); O['sentences'] = len(ids); json.dump({k: v if np.isfinite(v) else None for k, v in O.items()}, open(sys.argv[2], 'w'), allow_nan=False); print(json.dumps(O))
