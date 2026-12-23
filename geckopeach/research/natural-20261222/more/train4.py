"""One training FROM ZERO of the form of k2 (29 outputs, h 256, constants of the voice, repaired closure instants, loss of ctrl.py), with the old 574 or with all 826 sentences of bdl.
  python3 train4.py <out dir> --set old|all --seed n [--steps 12000]
Settings are those of ctrl/ run s574 (the data curve): rate .002 / .01, 4 crops of 1.2 s, drop .12. The result is the mean of the weights over about the last 1,000 steps (ema.pkl), as in r3net/train3.py: no choice by loss.
Data: r3spk/data/bdl.pkl by speakers/load.py (it refuses sealed sentences and test texts). state.pkl is written with each held-out loss; the same command goes on from it."""
import argparse, json, os, pickle, sys, time
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../r3net', '/home/user/wt-r3spk/geckopeach/research/natural-20261222/speakers']
from net3 import *
from load import load
import optax
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--set', choices=('old', 'all')); ap.add_argument('--steps', type=int, default=12000); ap.add_argument('--stop', type=int); ap.add_argument('--seed', type=int, default=0); ap.add_argument('--lr', type=float, default=.002); ap.add_argument('--glr', type=float, default=.01); ap.add_argument('--start', help='go on from this network (rule M6)'); ap.add_argument('--every', type=int, default=1000); a = ap.parse_args()
os.makedirs(a.out, exist_ok=True); c = const(43); D, tr, va, te = load(['bdl']); va, te = va['bdl'], te['bdl']; new = [i for i in tr if i > 'bdl-b0148' and i[4] == 'b']; tr = [i for i in tr if a.set == 'all' or i not in set(new)]
assert not set(tr) & set(va + te) and max(D) <= 'bdl-b0450' and len(tr) == dict(old=574, all=826)[a.set], len(tr); trw = [i for i in tr for _ in range(round(len(D[i]['idx']) / 100))]; print(len(tr), 'train, %.1f min' % (sum(D[i]['dur'] for i in tr) / 60), len(va), 'val', vars(a), flush=True)
rng = np.random.default_rng(a.seed); B, K = 4, 120; SM, DROP = .15, .12
G0 = dict(rp=jnp.float32(S.inv(.45, .2, 1.3)), length=jnp.float32(0.), bar=jnp.float32(0.), floor=jnp.float32(-1.), eq=jnp.zeros(6)); SH = dict(net=init(rng, 256), g=G0); SH['g'] = extras(rng, SH['g']); SH['net'] = widen(SH['net'], rng); SH = jax.tree.map(jnp.asarray, pickle.load(open(a.start, 'rb'))['SH']) if a.start else SH; EM = SH
mk = [jnp.asarray(m) for m in masks(B, K)]; trb = Batch(D, trw, B, K, rng); vab = Batch(D, va, B, K, rng); trb.N = vab.N = 1400; vab = vab.all()
def loss(SH, b, key, train):
    k1, k2 = jax.random.split(key); r = net(SH['net'], b['idx'], b['flt'], b['pr'], k1 if train else None, DROP)[:, MG:-MG].reshape(B * K, -1); y, X = engine3(c, r, SH['g'], b['gci'], [k2], train); fl = melfloor(b['x'], B); l = specloss_(lms(b['x'], fl), lms(y[0], fl), mk, b['ok'], K); return l.mean() + smoothcost(X, B, K, SM), l
lab = lambda t: {'net': jax.tree.map(lambda _: 'n', t['net']), 'g': jax.tree.map(lambda _: 'g', t['g'])}; sch = lambda lr: optax.join_schedules([optax.linear_schedule(.05 * lr, lr, 100), optax.cosine_decay_schedule(lr, a.steps - 100, .05)], [100])
opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({'n': optax.adamw(sch(a.lr), b2=.98, weight_decay=.02, mask=lambda t: jax.tree.map(lambda v: getattr(v, 'ndim', 0) > 1, t)), 'g': optax.adam(sch(a.glr), b2=.98)}, lab)); st = opt.init(SH)
@jax.jit
def step(SH, EM, st, b, key, d):
    (_, l), gr = jax.value_and_grad(loss, has_aux=True)(SH, b, key, True); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, SH); SH = optax.apply_updates(SH, u); return SH, jax.tree.map(lambda p, q: d * p + (1 - d) * q, EM, SH), st, l.mean(), ok
ev = jax.jit(lambda SH, b: loss(SH, b, jax.random.PRNGKey(1), False)[1]); key = jax.random.PRNGKey(a.seed); Hi, ls, bad, n0, t0 = [], [], 0, 0, time.time(); sp = a.out + '/state.pkl'
if os.path.exists(sp): q = pickle.load(open(sp, 'rb')); SH, EM, st, key = jax.tree.map(jnp.asarray, q['s']); rng.bit_generator.state = q['rng']; trb.p, Hi, bad, n0 = q['p'], q['hist'], q['bad'], q['n']; print('goes on from step', n0, flush=True)
for n in range(n0, a.steps + 1):
    if n % a.every == 0 and (n > n0 or not Hi):
        v = np.mean([np.asarray(ev(EM, b)) for b in vab], 0); Hi.append(dict(step=n, val=round(float(v.mean()), 4), parts=[round(float(z), 3) for z in v], train=round(float(np.mean(ls)), 4) if ls else None, s=round(time.time() - t0), bad=bad)); ls = []; print(json.dumps(Hi[-1]), flush=True)
        pickle.dump(dict(SH=jax.tree.map(np.asarray, EM), step=n, val=float(v.mean()), args={**vars(a), 'noresid': False, 'sm': '7,3', 'tube': 43}, hist=Hi), open(a.out + '/ema.pkl', 'wb')); json.dump(dict(args=vars(a), hist=Hi), open(a.out + '/log.json', 'w'))
        pickle.dump(dict(s=jax.tree.map(np.asarray, (SH, EM, st, key)), rng=rng.bit_generator.state, p=trb.p, hist=Hi, bad=bad, n=n), open(sp + '~', 'wb')); os.replace(sp + '~', sp)
        if n == a.stop: break
    if n < a.steps: key, k = jax.random.split(key); SH, EM, st, l, ok = step(SH, EM, st, trb.next(), k, min(.999, (n + 1) / (n + 10))); ls.append(float(l)); bad += not bool(ok)
