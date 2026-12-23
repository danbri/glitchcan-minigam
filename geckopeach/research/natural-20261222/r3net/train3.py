"""Training of the third round, from ctrl/ctrl.py.  python3 train3.py <out dir> --start <net.pkl> --steps n [--ged] [--revive] [--data data-r.pkl] [--tube 46]
The mean of the weights over about the last 1,000 steps is kept (out/ema.pkl, the result) for all runs. Every --every steps: held-out losses on V of these mean weights: `l` = the loss of ctrl.py, `e` = the energy distance (net3.py)."""
import argparse, json, pickle, time
from net3 import *
from ctrl import split
import optax
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--start'); ap.add_argument('--steps', type=int, default=5000); ap.add_argument('--lr', type=float, default=.001); ap.add_argument('--glr', type=float, default=.005); ap.add_argument('--every', type=int, default=500); ap.add_argument('--seed', type=int, default=0); ap.add_argument('--data', default='data.pkl'); ap.add_argument('--tube', type=int, default=43); ap.add_argument('--ged', action='store_true'); ap.add_argument('--revive', action='store_true'); ap.add_argument('--rc', type=float, default=0.); ap.add_argument('--z', type=int, default=0, help='size of the random vector of each phone (with --ged)'); ap.add_argument('--irr', type=float, default=0., help='weight of the irregular part of voiced sound (net3.irrloss)'); ap.add_argument('--cell', type=float, default=0., help='weight of the energies inside the period (net3.cellloss)'); ap.add_argument('--gate', action='store_true', help='own size of the noise over the period'); ap.add_argument('--valve', action='store_true', help='releases of the stops (net3.valve); data-rel.pkl'); ap.add_argument('--drop', type=float, default=.12); ap.add_argument('--smc', type=float, default=.15); ap.add_argument('--wd', type=float, default=.02); a = ap.parse_args()
os.makedirs(a.out, exist_ok=True); c = const(a.tube); D = pickle.load(open(W + 'ctrl/data.pkl' if a.data == 'data.pkl' else W + 'r3net/' + a.data, 'rb')); U = json.load(open(W + 'ctrl/usable.json')); tr, va, te = split(D, U, 999); tr = tr + [i for i in D if i not in U]; assert not set(tr) & set(va + te) and max(tr) <= 'bdl-b0148'; trw = [i for i in tr for _ in range(round(len(D[i]['idx']) / 100))]; print(len(tr), 'train', len(va), 'val', vars(a), flush=True); rng = np.random.default_rng(a.seed); B, K = 4, 120
q = pickle.load(open(a.start, 'rb')); SH = jax.tree.map(jnp.asarray, q['SH']); SH = revive(SH, rng) if a.revive else SH; mk = [jnp.asarray(m) for m in masks(B, K)]
if a.gate and 'ga' not in SH['g']: SH['g'] = withgates(SH['g'])
if a.z and 'z' not in SH['net']: SH['net'] = {**SH['net'], 'z': jnp.asarray(rng.normal(size=(a.z, 16)) * .1, jnp.float32)}
if a.valve and 'vb' not in SH['g']: SH = withvalve(SH)
BT = BatchR if a.valve else BatchI if a.data != 'data.pkl' else BatchZ if a.z else Batch; trb = BT(D, trw, B, K, rng); vab = BT(D, va, B, K, rng).all()
def lossz(SH, b, key, train):
    k1, k2, k3, k4, k5 = jax.random.split(key, 5); y, X, R = [], [], []
    for kz, kn in ((k4, k2), (k5, k3)): r = netz(SH['net'], b['idx'], b['flt'], b['pr'], zof(kz, b['seg'], a.z), k1 if train else None, a.drop)[:, MG:-MG].reshape(B * K, -1); u, x = engine3(c, r, SH['g'], b['gci'], [kn], train); y += u; X.append(x); R.append(r)
    fl = melfloor(b['x'], B); mx = lms(b['x'], fl); my = [lms(v, fl) for v in y]; l = specloss_(mx, my[0], mk, b['ok'], K); e = edist(mx, *my, mk, b['ok']); return e.mean() + .5 * sum(smoothcost(x, B, K, a.smc) + a.rc * rawcost(r) for x, r in zip(X, R)), (l, e, jnp.zeros(8))
def loss(SH, b, key, train):
    if a.z: return lossz(SH, b, key, train)
    k1, k2, k3 = jax.random.split(key, 3); r = net(SH['net'], b['idx'], b['flt'], b['pr'], k1 if train else None, a.drop)[:, MG:-MG].reshape(B * K, -1); two = a.ged or not train; y, X = engine3(c, r, SH['g'], b['gci'], [k2, k3] if two else [k2], train, b.get('rel')); fl = melfloor(b['x'], B); mx = lms(b['x'], fl); my = [lms(v, fl) for v in y]; l = specloss_(mx, my[0], mk, b['ok'], K)
    e = edist(mx, *my, mk, b['ok']) if two else 0 * l; ir, ib = irrloss(y[0], b['x'], b['gci'], b['pm']) if 'pm' in b and (a.irr or a.cell or not train) else (0., jnp.zeros(7)); ce = cellloss(y[0], b['x'], b['gci'], b['pm'])[0] if a.cell else 0.; return (e if a.ged else l).mean() + a.irr * ir + a.cell * ce + smoothcost(X, B, K, a.smc) + a.rc * rawcost(r), (l, e, jnp.append(ib, a.cell * ce if a.cell else ir))
lab = lambda t: {'net': jax.tree.map(lambda _: 'n', t['net']), 'g': jax.tree.map(lambda _: 'g', t['g'])}; sch = lambda lr: optax.join_schedules([optax.linear_schedule(.05 * lr, lr, 100), optax.cosine_decay_schedule(lr, a.steps - 100, .05)], [100])
opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({'n': optax.adamw(sch(a.lr), b2=.98, weight_decay=a.wd, mask=lambda t: jax.tree.map(lambda v: getattr(v, 'ndim', 0) > 1, t)), 'g': optax.adam(sch(a.glr), b2=.98)}, lab)); st = opt.init(SH); EM = SH
@jax.jit
def step(SH, EM, st, b, key, d):
    (_, (l, e, ir)), gr = jax.value_and_grad(loss, has_aux=True)(SH, b, key, True); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, SH); SH = optax.apply_updates(SH, u); return SH, jax.tree.map(lambda p, q: d * p + (1 - d) * q, EM, SH), st, (l.mean(), e.mean(), ir[-1]), ok
ev = jax.jit(lambda SH, b: loss(SH, b, jax.random.PRNGKey(1), False)[1]); key = jax.random.PRNGKey(a.seed); H_ = []; ls = []; bad = 0; t0 = time.time()
for n in range(a.steps + 1):
    if n % a.every == 0:
        v = [[np.asarray(z) for z in ev(EM, b)] for b in vab]; ib = np.mean([z[2] for z in v], 0); v = np.array([z[:2] for z in v]).mean(0); H_.append(dict(step=n, l=round(float(v[0].mean()), 4), e=round(float(v[1].mean()), 4), irr=[round(float(z), 1) for z in ib], train=np.round(np.mean(ls, 0), 3).tolist() if ls else None, s=round(time.time() - t0), bad=bad)); print(json.dumps(H_[-1]), flush=True); ls = []
        pickle.dump(dict(SH=jax.tree.map(np.asarray, EM), step=n, val=float(v[0].mean()), args={**q['args'], **vars(a), 'noresid': False, 'sm': '7,3'}, hist=H_), open(a.out + '/ema.pkl', 'wb')); json.dump(dict(args=vars(a), hist=H_), open(a.out + '/log.json', 'w'))
    if n < a.steps: key, k = jax.random.split(key); SH, EM, st, l, ok = step(SH, EM, st, trb.next(), k, min(.999, (n + 1) / (n + 10))); ls.append([float(z) for z in l]); bad += not bool(ok)
