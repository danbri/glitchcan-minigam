"""Are the four values of `folds` in the page those of Python (../../pulse-20261229/scripts/rule.py)?   python3 equal.py <folder of pulses.mjs> <own.pkl> <pred-own.pkl> <out.json>
Python gets the normal numbers of the page, so each pulse can be compared. The noise of the breath is not the same, so the sounds are compared in bands and with regular.py; `chance` = Python against Python with other noise."""
import json, os, pickle, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../pulse-20261229/scripts')
import rule, say
from scipy.signal import resample_poly
from say import *
import regular
F, OWN, PRED, OUT = sys.argv[1:5]; D = pickle.load(open(OWN, 'rb'))['D']; P = pickle.load(open(PRED, 'rb')); J = json.load(open(F + '/pulses.json')); R = json.load(open(H + '/../../pulse-20261229/data/rule.json'))
breath = {k: v for k, v in R.items() if k not in ('per', 'amp', 'weak', 'most', 'wan')}; RULES = dict(none=None, breath=breath, soft=dict(R, weak=20), full=R); first = rule.uneven; now = {}
def uneven(T, voiced, logA, z, q):
    if 'z' not in now: return first(T, voiced, logA, z, q)
    n = len(now['z'][0]) - len(T); d, a, f = first(np.r_[np.full(n, .01), T], np.r_[np.zeros(n, bool), voiced], np.r_[np.zeros(n), logA], now['z'], q); now.update(d=d[n:], a=a[n:], la=logA, v=voiced, n=n); return d[n:], a[n:], f[n:]
rule.uneven = uneven; key = jax.random.PRNGKey; V = Voice(); W = Voice(); W.f = (lambda f: lambda *a: f(*a))(jax.jit(lambda i, l, p, m, g, rel, px: engine3(W.c, net(hearing(W.S['net'], m), i, l, p)[0], W.S['g'], g, [key(5)], False, rel, px)[0][0])); BAND = [(60, 300), (300, 1000), (1000, 2500), (2500, 5000), (5000, 7900)]
def bands(y): p = np.abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / 16000); return 10 * np.log10([p[(f >= a) & (f < b)].sum() / len(y) ** 2 * 16000 + 1e-20 for a, b in BAND])
O = {}; os.makedirs(F + '/py', exist_ok=True)
for k, q in RULES.items():
    py, js, other, late, strong, level, B, more, edge = {}, {}, {}, [], [], [], [], [], []
    for i, d in D.items():
        o = J[i][k]; now.clear()
        if 'random' in o: now['z'] = np.array(o['random']).reshape(-1, 3).T
        py[i] = np.asarray(V.say(d, P[i], q), float); sf.write(f'{F}/py/{k}-{i}.wav', py[i], 16000, subtype='FLOAT'); js[i] = resample_poly(sf.read(f'{F}/js/{k}-{i}.wav')[0], 1, 3)
        other[i] = np.asarray(W.say(d, P[i], q), float); n = min(len(py[i]), len(js[i])); B.append(bands(js[i][:n]) - bands(py[i][:n]))
        if 'random' in o:
            n = now['n']; m = np.array(o['moved'][n:]) - np.array(o['before'][n:]); v = now['v']; late.append(m - now['d']); strong.append((np.array(o['stronger'][n:]) - now['a']) * 8.686); level.append((np.array(o['level'][n:]) - now['la'])[v] * 8.686); more.append(m); edge.append(int((np.array(o['voiced'][n:]) != v).sum()))
    pool = regular.Pool(3); m = [regular.measure(list(x.values()), pool) if regular.measure.__code__.co_argcount > 1 else regular.measure(list(x.values())) for x in (js, py, other)]; pool.close(); B = np.array(B); r = dict(texts=len(D), bands_dB=B.mean(0).round(2).tolist(), bands_worst=np.abs(B).max(0).round(2).tolist(), page=m[0], python=m[1], chance=m[2])
    if late: a, b, c, e = map(np.concatenate, (late, strong, level, more)); r.update(pulses=len(a), voiced_differs=sum(edge), moved_ms=dict(spread=1e3 * float(e.std()), most=1e3 * float(np.abs(e).max())), late_ms=dict(rms=1e3 * float((a ** 2).mean() ** .5), most=1e3 * float(np.abs(a).max())), stronger_dB=dict(rms=float((b ** 2).mean() ** .5), most=float(np.abs(b).max())), level_dB=dict(rms=float((c ** 2).mean() ** .5), most=float(np.abs(c).max())))
    O[k] = r; print(k, json.dumps(r, default=float), flush=True)
json.dump(O, open(OUT, 'w'), indent=1, default=float)
