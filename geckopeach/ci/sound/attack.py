"""Tries to prove the measure and the input of the arm hear wrong (HEAR.md, section 7). No training. Same sentences, noise, floor and distance as measure.py.
  python3 attack.py <h1t.pkl> <hear.npz of a leg> <out.json> [name=ema.pkl of an end of control ...]
 1 loudness only: each sound gets the loudness of the recording in 20 ms ("+loud"). If today+loud came near to hear, the number would not show the drive of the tube.
 2 whisper: noise with the level of the recording in the 32 bands of the measure. It shows how good the number gets without any voice.
 3 exchange: one group of the controls comes from hear and all others from today (constants of the engine from hear in both).
 4 time: the picture is moved by some frames before the network hears it.
 5 breath: energy of the irregular part over the regular part in voiced sound (lack.split), minus that of the recording, dB, in 4 bands."""
import json, os, pickle, sys
from concurrent.futures import ThreadPoolExecutor
H0 = os.path.dirname(os.path.abspath(__file__)); R = H0 + '/../../research/natural-20261222'; sys.path[:0] = [R + '/plansound', R + '/speakers']
import lack as L
from mnet import *
from mdata import mdata
sys.path.insert(0, H0); from hear import hearing, norm, picture
import numpy as np
def npz(p): z = np.load(p); o = {}; [o.setdefault(k.split('/')[0], {}).__setitem__(k.split('/')[1], jnp.asarray(z[k])) for k in z.files if '/' in k]; return dict(SH=o, spk=json.loads(str(z['about']))['persons'])
def pkl(p): q = pickle.load(open(p, 'rb')); return dict(SH=jax.tree.map(jnp.asarray, q['SH']), spk=q['spk'])
today, hear = pkl(sys.argv[1]), npz(sys.argv[2]); more = {a.split('=')[0]: pkl(a.split('=')[1]) for a in sys.argv[4:]}; D, _, va, _ = mdata(['bdl']); T = 480; Z = norm(); c = tube(SECT['bdl']); ids = [i for i in va['bdl'] if len(D[i]['idx']) <= T]; pool = ThreadPoolExecutor(3)
F_ = lambda q: fold(q['SH'], [float(s == 'bdl') for s in q['spk']]); S0, S1 = F_(today), F_(hear)
ctl = jax.jit(lambda n, i, l, p, m: net(hearing(n, m) if 'ha' in n else n, i, l, p)[0]); snd = jax.jit(lambda r, g, gc, rel: engine3(c, r, g, gc, [jax.random.PRNGKey(99)], False, rel)[0][0])
TUBE, LOUD, VOICE = [*range(12), 27, 28], [21], [20, 21]; NOISE = [k for k in range(12, 27) if k not in VOICE]; HP = [L.butter(4, b, 'band', fs=16000, output='sos') for b in ((100, 1000), (1000, 2500), (2500, 4500), (4500, 7000))]
def lev(x): return np.convolve(x ** 2, L.H20, 'same')
def loud(y, x): e = lev(x); return y * np.sqrt(np.clip(e / (lev(y) + e.max() * 1e-7), 0, 1e4))
def breath(x, d): v = d['vo'] > 0; r, i = L.split(x, d['gci'], v); m = np.abs(i) > 0; return np.array([10 * np.log10((L.sosfiltfilt(s, i)[m] ** 2).sum() / (L.sosfiltfilt(s, r)[m] ** 2).sum()) for s in HP])
def one(i):
    d = D[i]; n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); g = d['gci']; g = g[g > .001]; N = 1300; g = np.append(g, g[-1] + .008 * np.arange(1, N - len(g) + 1)).astype(np.float32); rel = relpad([[a, r, 1e3, v, h, stopof(d, a)] for a, r, v, h in d['rel']]); P = picture(d, Z); M_ = lambda s: P[np.clip(j + s, 0, n - 1)][None]
    x = L.sosfiltfilt(L.lp, d['x'].astype(float)); N_ = len(x); fx = L.feat(x); G = d['gci']; v = d['vo'] > 0; wn = np.sin(np.pi * (np.arange(320) + .5) / 320); rng = np.random.default_rng(0); xr, xi = L.split(x, G, v); _, w0 = L.voiced(x, x, G, v, 'x', 'x'); u = np.zeros(N_)
    for a in range(0, N_ - 320, 160): q = np.fft.rfft(x[a:a + 320] * wn); u[a:a + 320] += np.fft.irfft(np.abs(q) * np.exp(2j * np.pi * rng.random(161))) * wn
    fl = np.array(L.dist(L.feat((xr + np.roll(xi, int(np.median(np.diff(G)) * L.FS))) * w0 + u * (1 - w0)), fx)); a_ = (d['idx'][j][None], d['flt'][j][None], d['pr'][j][None]); r0, r1 = np.asarray(ctl(S0['net'], *a_, M_(0))), np.asarray(ctl(S1['net'], *a_, M_(0))); swap = lambda k: (lambda r: (r.__setitem__((slice(None), k), r1[:, k]), r)[1])(r0.copy()); O = {}; W_ = {}
    def put(k, y, more_=False):
        assert np.isfinite(y).all(), (k, i); p = f'/tmp/attack-{i}.wav'; L.sf.write(p, np.clip(y, -1, 1), 16000); y, _ = L.load(p, x); os.remove(p); O[k] = np.array(L.dist(L.feat(y), fx)) - fl
        if more_: O[k + '+loud'] = np.array(L.dist(L.feat(loud(y, x)), fx)) - fl; W_[k] = breath(y, d) - bx
    bx = breath(x, d); f = lambda r, g_: np.asarray(snd(r, g_, g, rel))[:int(d['dur'] * 16000)]
    put('today', f(r0, S0['g']), True); put('hear', f(r1, S1['g']), True); [put(k, f(np.asarray(ctl(q['net'], *a_, M_(0))), q['g']), True) for k, q in CT.items()]
    put('today, constants of hear', f(r0, S1['g'])); [put('from hear: ' + k, f(swap(g_), S1['g'])) for k, g_ in dict(loudness=LOUD, voice_source=VOICE, noise=NOISE, voice_and_noise=VOICE + NOISE, tube=TUBE).items()]
    [put('picture %+d frames' % s, f(np.asarray(ctl(S1['net'], *a_, M_(s))), S1['g'])) for s in (-4, -2, -1, 1, 2, 4)]
    m = P.astype(np.float64) * Z[1]; pt = picture(dict(x=np.pad(f(r0, S0['g']), (0, 800)).astype(np.float32), idx=d['idx']), Z).astype(np.float64) * Z[1]; q = ((pt - pt.mean(1, keepdims=True) + m.mean(1, keepdims=True)) / Z[1]).astype(np.float16); put('picture: loudness of the recording, colour of today', f(np.asarray(ctl(S1['net'], *a_, q[j][None])), S1['g']))
    e = L.bands(x); w = np.random.default_rng(1).normal(size=N_); y = sum(np.sqrt(np.convolve(b, L.H20, 'same')) * L.sosfiltfilt(s, w) for b, s in zip(e, L.SOS))
    B = lambda y: np.stack([np.convolve(b, L.H20, 'same') for b in L.bands(y)]) + 1e-12; t = B(x); gn = np.ones_like(t); bp = np.stack([L.sosfiltfilt(s, w) for s in L.SOS])
    for _ in range(6): y = (gn * bp).sum(0); gn *= np.clip(np.sqrt(t / B(y)), .3, 3)
    put('whisper', (gn * bp).sum(0) * .1, True); k = np.arange(5, n - 5); s_ = {o: float(np.std(r1[k][:, o])) / max(1e-6, float(np.std(r0[k][:, o]))) for o in range(29)}; print(i, {k: round(float(v[0]), 2) for k, v in O.items()}, flush=True); return O, W_, s_
CT = {k: F_(q) for k, q in more.items()}; A = list(pool.map(one, ids)); se = lambda v: float(np.std(v, ddof=1) / len(v) ** .5); tab = {k: dict(level_dB=round(float(np.mean([a[0][k][0] for a in A])), 3), se=round(se([a[0][k][0] for a in A]), 3), beat=round(float(np.mean([a[0][k][1] for a in A])), 4)) for k in A[0][0]}
br = {k: np.round(np.mean([a[1][k] for a in A], 0), 1).tolist() for k in A[0][1]}; out = dict(sentences=len(ids), distances=tab, irregular_minus_recording_dB_100_1000_2500_4500_7000=br, movement_hear_over_today={str(o): round(float(np.mean([a[2][o] for a in A])), 2) for o in range(29)}); json.dump(out, open(sys.argv[3], 'w'), indent=1)
for k, v in tab.items(): print('%-55s %6.2f +-%.2f  beat %.4f' % (k, v['level_dB'], v['se'], v['beat']))
print(json.dumps(br)); print(out['movement_hear_over_today'])
