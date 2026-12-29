"""Checks of the input of the arm hear, before any training. Needs the data of data.py.   python3 hear-test.py      stops with an error if a check fails"""
import os, pickle, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hear import *
from mdata import mdata
D, tr, va, te = mdata(); z = norm(); q = pickle.load(open(R + '/g4four/nets/h1t.pkl', 'rb')); Q = jax.tree.map(jnp.asarray, q['SH']); E = {**Q, 'net': withear(Q['net'], 0)}; T20 = {i[4:] for i in open('/home/user/wt-diff-dl/t20.txt').read().split()}
num = lambda x: {i[4:] for s in x for i in x[s]}; assert not num(tr) & num(va) and not num(tr) & T20 and not num(va) & T20; print('1. sentences: %d numbers to train, %d held out (V), no number in both, none of T20' % (len(num(tr)), len(num(va))))
# 2. the voice at step 0 is that of today, sample by sample
def speak(Q, d, person, tubes, change=None):
    n = min(len(d['idx']), 300); g = d['gci']; g = np.append(g[(g > .001) & (g < n * .01 - .001)], 0)[:-1]; g = np.append(g, g[-1] + .008 * np.arange(1, 60)).astype(np.float32); SH = fold(Q, [float(s == person) for s in q['spk']]); m = picture(d, z)[:n]; m = m if change is None else change(m)
    w = hearing(SH['net'], jnp.asarray(m)[None]) if 'ha' in SH['net'] else SH['net']; r = net(w, d['idx'][:n][None], d['flt'][:n][None], d['pr'][:n][None])[0]; return np.asarray(engine3(tubes, r, SH['g'], g, [jax.random.PRNGKey(3)], False, relpad([[a, r_, 1e3, v, h, stopof(d, a)] for a, r_, v, h in d['rel']]))[0][0]), np.asarray(r)
for s in ('bdl', 'slt'):
    c = tube(SECT[s]); d = D[va[s][0]]; (y0, r0), (y1, r1) = speak(Q, d, s, c), speak(E, d, s, c); e = float(np.abs(y0 - y1).max()); assert e == 0 and np.isfinite(y0).all(), e; print('2.', s, 'step 0 against today: largest difference of a sample', e, 'of a control', float(np.abs(r0 - r1).max()))
# 3. time: a click at step k is loudest in frame k, and the picture of our copy of a sentence fits best without a shift
for k in (20, 77): x = np.zeros(16000 * 2); x[160 * k] = 1; p = raw(x, 200).sum(1); assert p[k] == p.max() and abs(p[k - 1] - p[k + 1]) < 1e-6
C = np.zeros(7); 
for i in va['bdl'][:4]:
    d = D[i]; y, _ = speak(Q, d, 'bdl', tube(SECT['bdl'])); n = len(y) // 160; a, b = raw(d['x'][:len(y)], n), raw(y, n); a, b = a - a.mean(0), b - b.mean(0); C += [np.corrcoef(a[5:-5].ravel(), b[5 + l:n - 5 + l].ravel())[0, 1] / 4 for l in range(-3, 4)]
print('3. recording against our copy, shift -30 to +30 ms, correlation', C.round(3)); assert C.argmax() == 3
# 4. the crops: the picture frame of step k is the sound at 160 k of the same crop
rng = np.random.default_rng(1); ids = tr['rms'][:5]
for i in ids: D[i]['mel'] = picture(D[i], z)
b = BatchH(D, ids, 1, 120, rng).next(); p = (raw(np.concatenate([b['x'], np.zeros(800)]), 120) - z[0]) / z[1]; e = float(np.abs(p[3:-3] - b['mel'][0, MG + 3:MG + 117]).max()); assert e < .01, e; print('4. picture in a crop against the picture of the sound of the crop: largest difference', round(e, 4), 'spreads')
# 5. how far the network hears: with made-up last weights, one changed frame moves only the controls near it
E2 = {**E, 'net': {**E['net'], 'ho': jnp.asarray(rng.normal(size=E['net']['ho'].shape) * .05, jnp.float32)}}; d = D[va['bdl'][0]]; c = tube(SECT['bdl'])
def bump(m): m = m.copy(); m[100] += 2; return m
r1, r2 = speak(E2, d, 'bdl', c)[1], speak(E2, d, 'bdl', c, bump)[1]; k = np.flatnonzero(np.abs(r1 - r2).max(1) > 1e-6) - 100; print('5. one frame changes the controls from step %+d to %+d (margin of a crop: %d)' % (k.min(), k.max(), MG)); assert -MG <= k.min() and k.max() <= MG and k.min() == -k.max()
n = lambda t: sum(v.size for v in jax.tree.leaves(t)); print('6. values: network %d, new layer %d' % (n(Q['net']), n(E['net']) - n(Q['net'])))
print('hear-test: all checks pass')
