"""The engine speaks with the times, pitch and pulses of a data file of person.py; the network may hear a picture. Distances to the sound of Kokoro as in ../../../ci/sound/measure.py and attack.py.
  from drive import *;  y = Speaker(net, mix, gmix, sections).say(d, picture)      picture: (frames, 40) as hear.picture(), or None
  python3 drive.py choose <hear.npz> <dev.pkl>      which person and tube fit Kokoro best when the network was never trained on him (dev sentences only)"""
import json, os, pickle, sys
from concurrent.futures import ThreadPoolExecutor
H1 = os.path.dirname(os.path.abspath(__file__)); G = H1 + '/../../..'; H0 = G + '/ci/sound'; R0 = G + '/research/natural-20261222'; W0 = '/home/user/wt-diff-dl/'; sys.path[:0] = [R0 + '/plansound', R0 + '/speakers']
if not os.path.exists(W0 + 'signal/data-rel2.pkl'): os.makedirs(W0 + 'signal', exist_ok=True); pickle.dump({}, open(W0 + 'signal/data-rel2.pkl', 'wb'))
import lack as L
from mnet import *
sys.path.insert(0, H0); from hear import hearing, norm, picture
import numpy as np
Z = norm(); TODAY = R0 + '/g4four/nets/h1t.pkl'; SEC = {**SECT, 'b50': 50, 'r51': 51, 'r44': 44, 's33': 33, 's39': 39, 'c35': 35}; VO = json.load(open(R0 + '/g4four/voices.json'))['man']
def load(p):
    if p.endswith('.npz'): z = np.load(p); o = {}; [o.setdefault(k.split('/')[0], {}).__setitem__(k.split('/')[1], jnp.asarray(z[k])) for k in z.files if '/' in k]; return dict(SH=o, spk=json.loads(str(z['about']))['persons'])
    q = pickle.load(open(p, 'rb')); return dict(q, SH=jax.tree.map(jnp.asarray, q['SH']))
def engine_px(rule):
    if not rule: return None
    sys.path.insert(0, H1 + '/../../pulse-20261229/scripts'); from rule import engine; return jax.tree.map(lambda v: jnp.asarray(v, jnp.float32), engine(rule))
class Speaker:
    def __init__(s, q, mix, sections, gmix=None):
        if isinstance(mix, str): mix = [float(p == mix) for p in q['spk']]
        s.S = fold(q['SH'], mix); s.S = s.S if gmix is None else dict(s.S, g=fold(q['SH'], gmix)['g']); s.c = tube(sections); s.ears = 'ha' in s.S['net']; px = engine_px(q.get('engine'))  # a network that learned with the beat of the breath and the corner speaks with them
        s.f = jax.jit(lambda i, l, p, m, g, rel: engine3(s.c, net(hearing(s.S['net'], m) if s.ears else s.S['net'], i, l, p)[0], s.S['g'], g, [jax.random.PRNGKey(99)], False, rel, px)[0][0])
    def say(s, d, pic=None):
        n = len(d['idx']); T = next(t for t in (300, 480, 800, 1600, 3000) if t >= n); j = np.minimum(np.arange(T), n - 1); g = d['gci']; g = g[g > .001]; N = int(T * 2.8); g = np.append(g, g[-1] + .008 * np.arange(1, max(1, N - len(g) + 1)))[:N].astype(np.float32); pic = np.zeros((n, 40)) if pic is None else pic; a = int(np.ceil(len(d['rel']) / NR)) 
        r = [[a_, r_, 1e3, v, h, stopof(d, a_)] for a_, r_, v, h in d['rel']]; r = relpad(r[:NR]) if len(r) <= NR else np.asarray(r, np.float32); r = np.asarray(r); y = np.asarray(s.f(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None], jnp.asarray(np.asarray(pic, np.float32)[j][None]), g, r))[:int(d['dur'] * 16000)]; return y
class Judge:
    """distance of a sound to the recording d['x'], minus the distance of the recording with other noise"""
    def __init__(s, d):
        x = L.sosfiltfilt(L.lp, d['x'].astype(float)); n = len(x); g = d['gci']; v = d['vo'] > 0; wn = np.sin(np.pi * (np.arange(320) + .5) / 320); rng = np.random.default_rng(0); xr, xi = L.split(x, g, v); _, w0 = L.voiced(x, x, g, v, 'x', 'x'); u = np.zeros(n)
        for a in range(0, n - 320, 160): q = np.fft.rfft(x[a:a + 320] * wn); u[a:a + 320] += np.fft.irfft(np.abs(q) * np.exp(2j * np.pi * rng.random(161))) * wn
        s.d, s.x, s.fx = d, x, L.feat(x); s.floor = L.dist(L.feat((xr + np.roll(xi, int(np.median(np.diff(g)) * L.FS))) * w0 + u * (1 - w0)), s.fx)[0]; s.b = s.breath(x)
    def breath(s, x): r, i = L.split(x, s.d['gci'], s.d['vo'] > 0); m = np.abs(i) > 0; h = L.butter(4, (100, 1000), 'band', fs=16000, output='sos'); return 10 * np.log10((L.sosfiltfilt(h, i)[m] ** 2).sum() / (L.sosfiltfilt(h, r)[m] ** 2).sum())
    def __call__(s, y):
        assert np.isfinite(y).all(); p = f'/tmp/drive-{os.getpid()}-{id(s)}.wav'; y = np.pad(y, (0, max(0, len(s.x) - len(y))))[:len(s.x)]; L.sf.write(p, np.clip(y, -1, 1), 16000); y, _ = L.load(p, s.x); os.remove(p); lev = lambda x: np.convolve(x ** 2, L.H20, 'same'); e = lev(s.x); z = y * np.sqrt(np.clip(e / (lev(y) + e.max() * 1e-7), 0, 1e4)); return [L.dist(L.feat(y), s.fx)[0] - s.floor, L.dist(L.feat(z), s.fx)[0] - s.floor, s.breath(y) - s.b]
def table(name, A): A = np.asarray(A); m, e = A.mean(0), A.std(0, ddof=1) / len(A) ** .5; print('%-34s level %.2f +-%.2f  colour %.2f  breath %+.1f dB' % (name, m[0], e[0], m[1], m[2]), flush=True); return dict(level=round(float(m[0]), 3), se=round(float(e[0]), 3), colour=round(float(m[1]), 3), breath=round(float(m[2]), 2))
if __name__ == '__main__' and sys.argv[1] == 'choose':
    q = load(sys.argv[2]); D = pickle.load(open(sys.argv[3], 'rb'))['D']; ids = list(D); J = [Judge(D[i]) for i in ids]; pool = ThreadPoolExecutor(4); P = [picture(D[i], Z) for i in ids]; O = {}; t = load(TODAY)
    def go(name, *a):
        s = Speaker(*a); Y = list(pool.map(lambda k: s.say(D[ids[k]], P[k]), range(len(ids)))); bad = sum(not np.isfinite(y).all() for y in Y)
        if bad: print(name, 'not finite in', bad, 'sentences: left out', flush=True); return
        O[name] = table(name, list(pool.map(lambda k: J[k](Y[k]), range(len(ids)))))
    go('today, man 3', t, VO['mix'], VO['sections'], VO['gmix']); go('hear, man 3', q, VO['mix'], VO['sections'], VO['gmix']); [go('hear, ' + p, q, p, SEC[p]) for p in ('bdl', 'rms', 'b50', 'r51', 'r44')]  # the men; the women's tubes are too short for this voice (slt gave values that are not finite)
    b = min((k for k in O if k.startswith('hear, ') and 'man' not in k), key=lambda k: O[k]['level'])[6:]; print('best person', b); [go(f'hear, {b}, {n} sections', q, b, n) for n in (44, 46, 50) if n != SEC[b]]; go('today, ' + b, t, b, SEC[b]); json.dump(O, open(sys.argv[4], 'w'), indent=1)
