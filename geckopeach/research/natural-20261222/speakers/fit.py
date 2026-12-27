"""Start values of the voice constants of one speaker: only the constants g of ctrl/net.py move (tract length, Rp, bar, floor, equaliser, noise spectra, pulse shapes); the network s574 (trained on bdl) is frozen. No network training.
  python3 fit.py <spk> --steps 500 [--l0 1.05] [--only length,...] [--every 50] [--out name]
The pitch feature is moved to the median of bdl, because the network knows only his range. V of the speaker (20 sentences) gives the held-out loss. Length limits here .7 to 1.3 (synth.py .88 to 1.24), so a value at the limit is visible."""
import argparse, json, pickle, sys, os, time
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../ctrl']
from net import *
import optax
ap = argparse.ArgumentParser(); ap.add_argument('spk'); ap.add_argument('--steps', type=int, default=500); ap.add_argument('--l0', type=float, default=1.05); ap.add_argument('--fixl', action='store_true'); ap.add_argument('--every', type=int, default=100); ap.add_argument('--lr', type=float, default=.02); ap.add_argument('--out', default='fit'); ap.add_argument('--pr', default='pr'); a = ap.parse_args()
W = '/home/user/wt-diff-dl/'; S_ = W + 'r3spk/'; c = M.Const(W + 'js/js.json'); LB = (.7, 1.3); S.GL['length'] = (*LB, 1.); q = pickle.load(open(H + '/../ctrl/nets/s574.pkl', 'rb')); SH = jax.tree.map(jnp.asarray, q['SH']); g = {**SH['g'], 'length': jnp.float32(S.inv(a.l0, *LB))}
D = pickle.load(open(S_ + f'data/{a.spk}.pkl', 'rb')); med = lambda D: float(np.median(np.concatenate([d['flt'][:, 12] for d in D.values() if d['split'] == 'train']))); mb = json.load(open(S_ + 'bdl-median-lf.json')) if a.spk != 'bdl' else med(D)
if a.spk == 'bdl': json.dump(mb, open(S_ + 'bdl-median-lf.json', 'w'))
sh = med(D) - mb
for d in D.values(): d['flt'] = d['flt'].copy(); d['flt'][:, 12] -= sh; d['pr'] = d[a.pr]
tr = [i for i in D if D[i]['split'] == 'train']; va = [i for i in D if D[i]['split'] == 'V']; trw = [i for i in tr for _ in range(round(len(D[i]['idx']) / 100))]; rng = np.random.default_rng(0); B, K = 4, 120; mk = [jnp.asarray(m) for m in masks(B, K)]; trb = Batch(D, trw, B, K, rng); trb.N = 1500; vb = Batch(D, va, B, K, rng); vb.N = 1500; vab = vb.all(); print(a.spk, len(tr), len(va), 'pitch moved by %.3f' % sh, 'batches of V', len(vab), flush=True)
def loss(g, b, key, train):
    r = jax.lax.stop_gradient(net(SH['net'], b['idx'], b['flt'], b['pr'])[:, MG:-MG].reshape(B * K, -1)); g = {**g, 'length': jax.lax.stop_gradient(g['length'])} if a.fixl else g; y, X = fast(c, r, g, b['gci'], key, True); fl = melfloor(b['x'], B); l = specloss_(lms(b['x'], fl), lms(y, fl), mk, b['ok'], K); return l.mean(), l
opt = optax.chain(optax.clip_by_global_norm(5.), optax.adam(optax.join_schedules([optax.linear_schedule(.1 * a.lr, a.lr, 30), optax.cosine_decay_schedule(a.lr, a.steps - 30, .05)], [30]), b2=.98)); st = opt.init(g)
@jax.jit
def step(g, st, b, key): (l, _), gr = jax.value_and_grad(loss, has_aux=True)(g, b, key, True); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, g); return optax.apply_updates(g, u), st, l, ok
ev = jax.jit(lambda g, b: loss(g, b, jax.random.PRNGKey(1), False)[1]); L = lambda g: float(LB[0] + (LB[1] - LB[0]) * jax.nn.sigmoid(g['length'])); key = jax.random.PRNGKey(0); Hs = []; t0 = time.time(); ls = []; bad = 0
for n in range(a.steps + 1):
    if n % a.every == 0: Hs.append(dict(step=n, V=round(float(np.mean([np.asarray(ev(g, b)) for b in vab])), 4), train=round(float(np.mean(ls)), 4) if ls else None, length=round(L(g), 4), rp=round(float(.2 + 1.1 * jax.nn.sigmoid(g['rp'])), 3), bar=round(float(g['bar']), 2), floor=round(float(g['floor']), 2), s=round(time.time() - t0), bad=bad)); print(json.dumps(Hs[-1]), flush=True); ls = []
    if n < a.steps: key, k = jax.random.split(key); g, st, l, ok = step(g, st, trb.next(), k); ls.append(float(l)); bad += not bool(ok)
f = L(g); g = {k: np.asarray(v) for k, v in g.items()}; g.pop('length'); raw = {'0.88-1.24': float(S.inv(f, .88, 1.24)) if .885 < f < 1.235 else None, '0.70-1.30': float(S.inv(f, *LB))}  # not in g: the limits of synth.py (0.88) cut the women, the user must choose the limits
os.makedirs(S_ + a.spk, exist_ok=True)
pickle.dump(dict(g=g, length=f, length_raw=raw, hist=Hs, args=vars(a), pitch_shift=sh), open(S_ + f'{a.spk}/{a.out}.pkl', 'wb')); print(json.dumps(dict(spk=a.spk, length=round(f, 4), cm=round(f * c.n * M.C / (2 * M.FS), 2), length_for_46_sections=round(f * c.n / 46, 4), V=Hs[-1]['V'], V_start=Hs[0]['V'])))
