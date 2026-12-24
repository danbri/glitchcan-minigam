"""../g4man/train6.py with one change: --dev 1 = the speech model hears our sound and the recording through the same random device (rdev.py), new for each crop. The crops of a seed are the same as in train6.py; the spectral loss and the breath loss stay on the clean sound.
  python3 train7.py <out dir> --steps 3000 --seed s --hub w --layers 7 --band .23 --dev 1 [--weigh]     --weigh: size of the gradient of the speech model part against the spectral loss at the start (rule for the weight in README.md).
  The log also has the distance on V behind 8 fixed random devices (`hubdev`). Result: out/ema.pkl = mean of the last weights (no choice by loss)."""
import argparse, json, pickle, time, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../r3net'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../signal'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../g4man')
from net3 import *
from ctrl import split
from hubloss import Hub
from bandloss import bandloss
from habits import withhabits, morein
import optax, rdev
S0 = '/home/user/wt-diff-dl/signal/'
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--start', default=S0 + 'k8.pkl'); ap.add_argument('--steps', type=int, default=3000); ap.add_argument('--lr', type=float, default=.001); ap.add_argument('--glr', type=float, default=.005); ap.add_argument('--every', type=int, default=500); ap.add_argument('--seed', type=int, default=0); ap.add_argument('--hub', type=float, default=0.); ap.add_argument('--layers', default='14'); ap.add_argument('--nh', type=int, default=2, help='crops of the four that the speech model hears'); ap.add_argument('--spec', type=float, default=1.); ap.add_argument('--band', type=float, default=0.); ap.add_argument('--z', help='habits: numbers for each phone (zdata.py), inputs for the phone before, this and the next'); ap.add_argument('--dev', type=int, default=0); ap.add_argument('--clean', type=float, default=1 / 3, help='share of the crops without a device'); ap.add_argument('--weigh', action='store_true'); ap.add_argument('--rc', type=float, default=.01); ap.add_argument('--drop', type=float, default=.12); ap.add_argument('--smc', type=float, default=.15); ap.add_argument('--wd', type=float, default=.02); a = ap.parse_args()
os.makedirs(a.out, exist_ok=True); c = const(43); D = pickle.load(open(S0 + 'data-rel2.pkl', 'rb')); ZT = pickle.load(open(a.z, 'rb')) if a.z else None; NZ = ZT['_']['E'].shape[1] if a.z else 0; D = withhabits(D, ZT); U = json.load(open(W + 'ctrl/usable.json')); tr, va, te = split(D, U, 999); tr = tr + [i for i in D if i not in U]; assert not set(tr) & set(va + te) and max(tr) <= 'bdl-b0148'; trw = [i for i in tr for _ in range(round(len(D[i]['idx']) / 100))]; print(len(tr), 'train', len(va), 'val', vars(a), flush=True); rng = np.random.default_rng(a.seed); B, K = 4, 120
q = pickle.load(open(a.start, 'rb')); SH = jax.tree.map(jnp.asarray, q['SH']); SH = morein(SH, 3 * NZ) if a.z and SH['net']['a'].shape[0] == 128 else SH; mk = [jnp.asarray(m) for m in masks(B, K)]; trb = BatchR(D, trw, B, K, rng); vab = BatchR(D, va, B, K, rng).all()
HB = Hub(S0 + 'hubert/pytorch_model.bin', S0 + 'stats.npz', [int(v) for v in a.layers.split(',')], B, K); HP = HB.P
drng = np.random.default_rng(7000 + a.seed); HV = [jnp.asarray(rdev.draws(np.random.default_rng(1000 + j), B, 0)) for j in range(2)]
def batch(): b = trb.next(); b['H'] = rdev.draws(drng, a.nh, a.clean) if a.dev else np.zeros(1, np.complex64); return b
def hubd(HP, y, x, ok, n, H=None): ok = ok.reshape(B, K)[:n]; m = jnp.repeat(ok, 160, 1); y, x = [s.reshape(B, K * 160)[:n] * m for s in (y, x)]; y, x = (y, x) if H is None else rdev.through(H, y, x); return HB.dist(HB.feats(HP, y), jax.lax.stop_gradient(HB.feats(HP, x)), ok)
def sound(SH, b, key, train):
    k1, k2 = jax.random.split(key); r = net(SH['net'], b['idx'], b['flt'], b['pr'], k1 if train else None, a.drop)[:, MG:-MG].reshape(B * K, -1); y, X = engine3(c, r, SH['g'], b['gci'], [k2], train, b['rel']); return r, y[0], X
def spec(y, b): fl = melfloor(b['x'], B); return specloss_(lms(b['x'], fl), lms(y, fl), mk, b['ok'], K).mean()
def loss(SH, HP, b, key):
    r, y, X = sound(SH, b, key, True); l = spec(y, b); h = hubd(HP, y, b['x'], b['ok'], a.nh, b['H'] if a.dev else None) if a.hub else jnp.zeros(1); v = bandloss(y, b['x'], b['gci'], b['pm'])[0] if a.band else 0.; return a.spec * l + a.hub * h.mean() + a.band * v + smoothcost(X, B, K, a.smc) + a.rc * rawcost(r), (l, h, v)
if a.weigh:
    f = lambda w: jax.jit(jax.grad(lambda SH, HP, b, k: (lambda r, y, X: w[0] * spec(y, b) + (w[1] * hubd(HP, y, b['x'], b['ok'], a.nh, b['H'] if a.dev else None).mean() if w[1] else 0.))(*sound(SH, b, k, True)))); fs, fh = f((1., 0.)), f((0., 1.)); G = lambda t: np.concatenate([np.asarray(v).ravel() for v in jax.tree.leaves(t['net'])]); R = []; m = [0., 0.]
    for n in range(12): b, k = batch(), jax.random.PRNGKey(n); u, v = G(fs(SH, HP, b, k)), G(fh(SH, HP, b, k)); m = [m[0] + u / 12, m[1] + v / 12]; R.append([np.linalg.norm(u), np.linalg.norm(v), u @ v / np.linalg.norm(u) / np.linalg.norm(v)]); print(n, np.round(R[-1], 4), flush=True)
    R = np.array(R); print('median size: spectral %.4f, new part %.4f, ratio %.3f; cosine of the two in one step %.2f, of the means %.2f' % (np.median(R[:, 0]), np.median(R[:, 1]), np.median(R[:, 0]) / np.median(R[:, 1]), R[:, 2].mean(), m[0] @ m[1] / np.linalg.norm(m[0]) / np.linalg.norm(m[1]))); sys.exit()
lab = lambda t: {'net': jax.tree.map(lambda _: 'n', t['net']), 'g': jax.tree.map(lambda _: 'g', t['g'])}; sch = lambda lr: optax.join_schedules([optax.linear_schedule(.05 * lr, lr, 100), optax.cosine_decay_schedule(lr, a.steps - 100, .05)], [100])
opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({'n': optax.adamw(sch(a.lr), b2=.98, weight_decay=a.wd, mask=lambda t: jax.tree.map(lambda v: getattr(v, 'ndim', 0) > 1, t)), 'g': optax.adam(sch(a.glr), b2=.98)}, lab)); st = opt.init(SH); EM = SH
@jax.jit
def step(SH, EM, st, HP, b, key, d):
    (_, (l, h, v)), gr = jax.value_and_grad(loss, has_aux=True)(SH, HP, b, key); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, SH); SH = optax.apply_updates(SH, u); return SH, jax.tree.map(lambda p, q: d * p + (1 - d) * q, EM, SH), st, jnp.stack([l, h.mean(), v]), ok
@jax.jit
def ev(SH, HP, b): r, y, X = sound(SH, b, jax.random.PRNGKey(1), False); return spec(y, b), jnp.concatenate([hubd(HP, y, b['x'], b['ok'], B), *[hubd(HP, y, b['x'], b['ok'], B, h) for h in HV]]), jnp.quantile(jnp.abs(r), .95, 0), *bandloss(y, b['x'], b['gci'], b['pm'])
key = jax.random.PRNGKey(a.seed); H_ = []; ls = []; bad = 0; t0 = time.time()
for n in range(a.steps + 1):
    if n % a.every == 0:
        v = [jax.tree.map(np.asarray, ev(EM, HP, b)) for b in vab]; H_.append(dict(step=n, l=round(float(np.mean([z[0] for z in v])), 4), hub=np.mean([z[1] for z in v], 0).round(4).tolist(), raw95=[float('%.1f' % x) for x in np.mean([z[2] for z in v], 0)], band=round(float(np.mean([z[3] for z in v])), 3), parts=[[float('%.1f' % x) for x in p] for p in np.mean([z[4] for z in v], 0)], train=np.round(np.mean(ls, 0), 4).tolist() if ls else None, s=round(time.time() - t0), bad=bad)); print(json.dumps({k: x for k, x in H_[-1].items() if k != 'raw95'}), flush=True); ls = []
        pickle.dump(dict(SH=jax.tree.map(np.asarray, EM), step=n, val=H_[-1]['l'], args={**q['args'], **vars(a), 'nz': NZ}, hist=H_), open(a.out + '/ema.pkl', 'wb')); json.dump(dict(args=vars(a), hist=H_), open(a.out + '/log.json', 'w'))
    if n < a.steps: key, k = jax.random.split(key); SH, EM, st, l, ok = step(SH, EM, st, HP, batch(), k, min(.999, (n + 1) / (n + 10))); ls.append([float(z) for z in l]); bad += not bool(ok)
