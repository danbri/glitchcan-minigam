"""Is a recording played slower or faster a good target for HuBERT?  (README.md section 2)   python3 target.py
Layer 7 (input of the transformer), each value divided by its spread (../signal/stats.npz). For 25 training sentences of each person: the spread of the values against stats.npz; the mean distance (root mean square) of each frame to the nearest frame of the real recordings of the OTHER three speakers (40 other sentences of each). lp = the speaker's own recording without the band that the slow recording has lost."""
import os, sys, json, pickle; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../signal', H + '/../speakers']
from hubert import *
from mdata import mdata, scaled, SCALED
from scipy.signal import resample_poly
S0 = '/home/user/wt-diff-dl/signal/'; z = np.load(S0 + 'stats.npz'); m, s = z['m7'], z['s7'] + .1 * np.median(z['s7']); P = load(S0 + 'hubert/pytorch_model.bin', 1); REAL = ['bdl', 'rms', 'slt', 'clb']; D, tr, _, _ = mdata(REAL); E, t2, _, _ = scaled(list(SCALED)); L = 72000
f = jax.jit(lambda P, x: apply(P, x[None], 1)[1][0][0])
def F(x): x = x[:L]; y = np.asarray(f(P, np.pad(x, (0, L - len(x))).astype(np.float32))); return y[2:nframes(len(x)) - 2]
act = lambda x: np.array([np.sqrt((x[320 * k + 40:320 * k + 360] ** 2).mean()) for k in range(nframes(min(len(x), L)))])[2:-2]
def sp(x): y = F(x); e = act(x); n = min(len(y), len(e)); return y[:n][e[:n] > .02 * np.abs(x).max()]   # without the pauses
ids = {r: [i[4:] for i in tr[r]] for r in REAL}; test = sorted(set.intersection(*map(set, ids.values())))[::23][:25]; bank = {r: np.concatenate([sp(D[f'{r}-{i}']['x']) for i in [i for i in ids[r] if i not in test][::14][:40]]) for r in REAL}
print('test sentences', len(test), 'frames in the bank', {r: len(v) for r, v in bank.items()}, flush=True); N = {r: jnp.asarray((np.concatenate([bank[q] for q in REAL if q != r]) - m) / s, jnp.float32) for r in REAL}
near = jax.jit(lambda A, B: jnp.sqrt(jnp.maximum((A ** 2).sum(1)[:, None] + (B ** 2).sum(1)[None] - 2 * A @ B.T, 0).min(1) / A.shape[1])); O = {}
def one(name, xs, r):
    a = [sp(x) for x in xs]; v = np.concatenate(a); q = v.std(0) / z['s7']; d = [float(near(jnp.asarray((y - m) / s, jnp.float32), N[r]).mean()) for y in a]; O[name] = d; print('%-8s nearest real frame of other speakers %.3f +- %.3f   spread against stats.npz: median %.2f, 5 to 95 %% of the values %.2f to %.2f' % (name, np.mean(d), np.std(d, ddof=1) / len(d) ** .5, np.median(q), *np.quantile(q, (.05, .95))), flush=True)
for r in REAL: one(r, [D[f'{r}-{i}']['x'] for i in test], r)
for c, (r, o, n) in SCALED.items():
    one(c, [E[f'{c}-{i}']['x'] for i in test], r); d = np.array(O[c]) - np.array(O[r]); print('         minus the speaker himself %+.3f +- %.3f' % (d.mean(), d.std(ddof=1) / len(d) ** .5))
one('bdl-lp', [resample_poly(resample_poly(D[f'bdl-{i}']['x'].astype(float), 9, 10), 10, 9)[:len(D[f'bdl-{i}']['x'])] for i in test], 'bdl'); json.dump(O, open(H + '/target.json', 'w'))
