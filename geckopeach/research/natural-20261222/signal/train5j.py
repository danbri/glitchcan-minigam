"""Training with a speech model in the loss, from ../r3net/train3.py (form of k8: valve, repaired instants, 29 outputs, cost on raw values).
  python3 train5.py <out dir> --start k8.pkl --steps n --seed s [--hub w --layers 10,14 --nh 2] [--weigh]     without --hub: the control. Result: out/ema.pkl = mean of the last weights (no choice by loss).
--weigh: only measures the size of the gradients of the two losses in the network at the start (rule for the weight in README.md)."""
import argparse, json, pickle, time, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../r3net')
from net3 import *
from ctrl import split
from hubloss import Hub
import optax
S0 = '/home/user/wt-diff-dl/signal/'
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--start', default=S0 + 'k8.pkl'); ap.add_argument('--steps', type=int, default=3000); ap.add_argument('--lr', type=float, default=.001); ap.add_argument('--glr', type=float, default=.005); ap.add_argument('--every', type=int, default=500); ap.add_argument('--seed', type=int, default=0); ap.add_argument('--hub', type=float, default=0.); ap.add_argument('--layers', default='14'); ap.add_argument('--nh', type=int, default=2, help='crops of the four that the speech model hears'); ap.add_argument('--spec', type=float, default=1.); ap.add_argument('--jed', type=int, default=0, help='energy distance over whole patches of the spectra: length of a patch in ms; two sounds with other random numbers and noise'); ap.add_argument('--z', type=int, default=0, help='random numbers for each phone (with --jed)'); ap.add_argument('--tie', type=float, default=0., help='with --z: cost that keeps the noise outputs at those of the start'); ap.add_argument('--weigh', action='store_true'); ap.add_argument('--rc', type=float, default=.01); ap.add_argument('--drop', type=float, default=.12); ap.add_argument('--smc', type=float, default=.15); ap.add_argument('--wd', type=float, default=.02); a = ap.parse_args()
os.makedirs(a.out, exist_ok=True); c = const(43); D = pickle.load(open(S0 + 'data-rel2.pkl', 'rb')); U = json.load(open(W + 'ctrl/usable.json')); tr, va, te = split(D, U, 999); tr = tr + [i for i in D if i not in U]; assert not set(tr) & set(va + te) and max(tr) <= 'bdl-b0148'; trw = [i for i in tr for _ in range(round(len(D[i]['idx']) / 100))]; print(len(tr), 'train', len(va), 'val', vars(a), flush=True); rng = np.random.default_rng(a.seed); B, K = 4, 120
q = pickle.load(open(a.start, 'rb')); SH = jax.tree.map(jnp.asarray, q['SH']); mk = [jnp.asarray(m) for m in masks(B, K)]; trb = BatchR(D, trw, B, K, rng); vab = BatchR(D, va, B, K, rng).all()
if a.z and 'z' not in SH['net']: SH['net'] = {**SH['net'], 'z': jnp.asarray(rng.normal(size=(a.z, 16)) * .1, jnp.float32)}
TE = {k: v for k, v in SH['net'].items() if k != 'z'}; NO = jnp.asarray([OUT.index('asp'), OUT.index('hf'), 22, 23, 24, 25, 26])
HB = Hub(S0 + 'hubert/pytorch_model.bin', S0 + 'stats.npz', [int(v) for v in a.layers.split(',')], B, K); HP = HB.P
def hubd(HP, y, x, ok, n): ok = ok.reshape(B, K)[:n]; f = lambda s: HB.feats(HP, s.reshape(B, K * 160)[:n] * jnp.repeat(ok, 160, 1)); return HB.dist(f(y), jax.lax.stop_gradient(f(x)), ok)
def sound(SH, b, key, train):
    k1, k2 = jax.random.split(key); r = netz(SH['net'], b['idx'], b['flt'], b['pr'], zof(jax.random.fold_in(key, 9), b['seg'], a.z) if a.z else None, k1 if train else None, a.drop)[:, MG:-MG].reshape(B * K, -1); y, X = engine3(c, r, SH['g'], b['gci'], [k2], train, b['rel']); return r, y[0], X
def spec(y, b): fl = melfloor(b['x'], B); return specloss_(lms(b['x'], fl), lms(y, fl), mk, b['ok'], K).mean()
def patch(d, h): w = max(1, a.jed * 16 // h); q = jnp.concatenate([jnp.zeros(1), jnp.cumsum((d ** 2).mean(1))]); i = np.arange(d.shape[0]); return jnp.sqrt((q[np.minimum(i + w // 2 + 1, len(i))] - q[np.maximum(i - (w - 1) // 2, 0)]) / w + .01)
def jed(b, y1, y2):
    """energy distance; the norm is over ALL bands and frames of a patch together, so bands that do not belong together cost"""
    fl = melfloor(b['x'], B); o = []
    for x, u, v, m, (n, _, h) in zip(lms(b['x'], fl), lms(y1, fl), lms(y2, fl), mk, S.RES): w = m * jnp.repeat(b['ok'], 160 // h); o.append(jnp.sum((.5 * (patch(u - x, h) + patch(v - x, h)) - .5 * patch(u - v, h)) * w) / jnp.sum(w))
    return jnp.stack(o).mean()
def lossj(SH, HP, b, key):
    k = jax.random.split(key, 5); o = []
    for kz, kn in ((k[1], k[2]), (k[3], k[4])): r = netz(SH['net'], b['idx'], b['flt'], b['pr'], zof(kz, b['seg'], a.z), k[0], a.drop)[:, MG:-MG].reshape(B * K, -1); y, X = engine3(c, r, SH['g'], b['gci'], [kn], True, b['rel']); o.append((r, y[0], X))
    t = net(TE, b['idx'], b['flt'], b['pr'])[:, MG:-MG].reshape(B * K, -1)[:, NO]; e = jed(b, o[0][1], o[1][1]); return e + .5 * sum(smoothcost(X, B, K, a.smc) + a.rc * rawcost(r) + a.tie * jnp.mean((r[:, NO] - t) ** 2) for r, _, X in o), (spec(o[0][1], b), e[None])
def loss(SH, HP, b, key):
    if a.jed: return lossj(SH, HP, b, key)
    r, y, X = sound(SH, b, key, True); l = spec(y, b); h = hubd(HP, y, b['x'], b['ok'], a.nh) if a.hub else jnp.zeros(1); return a.spec * l + a.hub * h.mean() + smoothcost(X, B, K, a.smc) + a.rc * rawcost(r), (l, h)
if a.weigh:
    f = lambda w: jax.jit(jax.grad(lambda SH, HP, b, k: (lambda r, y, X: w[0] * spec(y, b) + (w[1] * hubd(HP, y, b['x'], b['ok'], a.nh).mean() if w[1] else 0.))(*sound(SH, b, k, True)))); fs, fh = f((1., 0.)), f((0., 1.)); G = lambda t: np.concatenate([np.asarray(v).ravel() for v in jax.tree.leaves(t['net'])]); R = []; m = [0., 0.]
    for n in range(12): b, k = trb.next(), jax.random.PRNGKey(n); u, v = G(fs(SH, HP, b, k)), G(fh(SH, HP, b, k)); m = [m[0] + u / 12, m[1] + v / 12]; R.append([np.linalg.norm(u), np.linalg.norm(v), u @ v / np.linalg.norm(u) / np.linalg.norm(v)]); print(n, np.round(R[-1], 4), flush=True)
    R = np.array(R); print('median size: spectral %.4f, speech model %.4f, ratio %.3f; cosine of the two in one step %.2f, of the means %.2f' % (np.median(R[:, 0]), np.median(R[:, 1]), np.median(R[:, 0]) / np.median(R[:, 1]), R[:, 2].mean(), m[0] @ m[1] / np.linalg.norm(m[0]) / np.linalg.norm(m[1]))); sys.exit()
lab = lambda t: {'net': jax.tree.map(lambda _: 'n', t['net']), 'g': jax.tree.map(lambda _: 'g', t['g'])}; sch = lambda lr: optax.join_schedules([optax.linear_schedule(.05 * lr, lr, 100), optax.cosine_decay_schedule(lr, a.steps - 100, .05)], [100])
opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({'n': optax.adamw(sch(a.lr), b2=.98, weight_decay=a.wd, mask=lambda t: jax.tree.map(lambda v: getattr(v, 'ndim', 0) > 1, t)), 'g': optax.adam(sch(a.glr), b2=.98)}, lab)); st = opt.init(SH); EM = SH
@jax.jit
def step(SH, EM, st, HP, b, key, d):
    (_, (l, h)), gr = jax.value_and_grad(loss, has_aux=True)(SH, HP, b, key); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, SH); SH = optax.apply_updates(SH, u); return SH, jax.tree.map(lambda p, q: d * p + (1 - d) * q, EM, SH), st, jnp.stack([l, h.mean()]), ok
@jax.jit
def ev(SH, HP, b): r, y, X = sound(SH, b, jax.random.PRNGKey(1), False); return spec(y, b), hubd(HP, y, b['x'], b['ok'], B), jnp.quantile(jnp.abs(r), .95, 0)
key = jax.random.PRNGKey(a.seed); H_ = []; ls = []; bad = 0; t0 = time.time(); os.path.exists(a.out + '/stop') and os.remove(a.out + '/stop')
for n in range(a.steps + 1):
    if n % a.every == 0:
        v = [jax.tree.map(np.asarray, ev(EM, HP, b)) for b in vab]; H_.append(dict(step=n, l=round(float(np.mean([z[0] for z in v])), 4), hub=np.mean([z[1] for z in v], 0).round(4).tolist(), raw95=[float('%.1f' % q) for q in np.mean([z[2] for z in v], 0)], train=np.round(np.mean(ls, 0), 4).tolist() if ls else None, s=round(time.time() - t0), bad=bad)); print(json.dumps(H_[-1]), flush=True); ls = []
        pickle.dump(dict(SH=jax.tree.map(np.asarray, EM), step=n, val=H_[-1]['l'], args={**q['args'], **vars(a)}, hist=H_), open(a.out + '/ema.pkl', 'wb')); json.dump(dict(args=vars(a), hist=H_), open(a.out + '/log.json', 'w'))
    if n < a.steps: key, k = jax.random.split(key); SH, EM, st, l, ok = step(SH, EM, st, HP, trb.next(), k, min(.999, (n + 1) / (n + 10))); ls.append([float(z) for z in l]); bad += not bool(ok)
