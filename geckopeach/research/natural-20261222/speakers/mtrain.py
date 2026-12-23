"""Training of one network for several speakers.  python3 mtrain.py <out dir> --start <net.pkl of one speaker, or ema.pkl of this program> --steps n [--warm 400] [--spk bdl,rms,slt,clb] [--b 1]
Each step: b crops of 1.2 s of EACH speaker (one gradient, the mean over the speakers). In the first --warm steps only the speaker vectors and the constants move. Loss and engine: ../r3net/train3.py --valve --rc .01 (as k8).
Result = mean of the last weights (out/ema.pkl). Held-out: V of each speaker."""
import argparse, json, pickle, time
from mnet import *
from mdata import mdata, scaled, SCALED
import optax
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--start'); ap.add_argument('--steps', type=int, default=8000); ap.add_argument('--warm', type=int, default=400); ap.add_argument('--spk', default='bdl,rms,slt,clb'); ap.add_argument('--b', type=int, default=1); ap.add_argument('--lr', type=float, default=.001); ap.add_argument('--slr', type=float, default=.003); ap.add_argument('--glr', type=float, default=.005); ap.add_argument('--every', type=int, default=500); ap.add_argument('--seed', type=int, default=0); ap.add_argument('--drop', type=float, default=.12); ap.add_argument('--smc', type=float, default=.15); ap.add_argument('--rc', type=float, default=.01); ap.add_argument('--wd', type=float, default=.02); ap.add_argument('--scaled', default='', help='scaled persons (mdata.py), e.g. b50,r51'); ap.add_argument('--k', type=int, default=0, help='speakers in one step (0 = all)'); ap.add_argument('--off', default='14', help='outputs that stay off: 14 = fr, hiss inside the tube (NET.md 5)'); a = ap.parse_args()
os.makedirs(a.out, exist_ok=True); spk = a.spk.split(','); D, tr, va, te = mdata(spk); base = spk
if a.scaled: E, t2, v2, hz = scaled(a.scaled.split(',')); D |= E; tr |= t2; va |= v2; spk = spk + a.scaled.split(','); SECT |= {c: SCALED[c][2] for c in t2}
T_ = {i[4:] for s in base for i in va[s] + te[s]}; assert not {i[4:] for s in spk for i in tr[s]} & T_ and max(i[4:] for i in D) <= 'b0148'
rng = np.random.default_rng(a.seed); B, K = a.b, 120; mk = [jnp.asarray(m) for m in masks(B, K)]; q = pickle.load(open(a.start, 'rb')); Q = jax.tree.map(jnp.asarray, q['SH']); Q = Q if 's' in Q else start(Q, spk)
if a.scaled and len(Q['s']['o']) < len(spk): j = jnp.array([q['spk'].index(s if s in q['spk'] else SCALED[s][0]) for s in spk]); Q = dict(Q, s={k: v[j] for k, v in Q['s'].items()}, g={k: v[j] for k, v in Q['g'].items()})  # a scaled person starts as his speaker
print(vars(a), {s: (len(tr[s]), len(va[s])) for s in spk}, flush=True)
def batch(ids): b = BatchR(D, ids, B, K, rng); b.N = int(B * K * 3.5); return b
trb = [batch([i for i in tr[s] for _ in range(round(len(D[i]['idx']) / 100))]) for s in spk]; vab = [batch(va[s]).all() for s in spk]; I = np.eye(len(spk), dtype=np.float32)
def loss(Q, b, mix, key, train, c):
    SH = fold(dead(Q), mix); k1, k2 = jax.random.split(key); r = net(SH['net'], b['idx'], b['flt'], b['pr'], k1 if train else None, a.drop)[:, MG:-MG].reshape(B * K, -1); y, X = engine3(c, r, SH['g'], b['gci'], [k2], train, b['rel']); fl = melfloor(b['x'], B); l = specloss_(lms(b['x'], fl), lms(y[0], fl), mk, b['ok'], K); return l.mean() + smoothcost(X, B, K, a.smc) + a.rc * rawcost(r), l.mean()
OFF = [int(v) for v in a.off.split(',') if v]
def dead(Q): j = jnp.asarray(OFF, int); return dict(Q, net={**Q['net'], 'o': Q['net']['o'].at[:, j].set(0.), 'ob': Q['net']['ob'].at[j].set(-3.5)}, s={**Q['s'], 'o': Q['s']['o'].at[:, j].set(0.)}) if OFF else Q
lab = lambda t: {k: jax.tree.map(lambda _: k, t[k]) for k in t}; cs = lambda lr, w0: optax.join_schedules([optax.linear_schedule(w0, w0, a.warm), optax.linear_schedule(.05 * lr, lr, 100), optax.cosine_decay_schedule(lr, max(a.steps - a.warm - 100, 1), .05)], [a.warm, a.warm + 100])
opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({'net': optax.adamw(cs(a.lr, 0.), b2=.98, weight_decay=a.wd, mask=lambda t: jax.tree.map(lambda v: getattr(v, 'ndim', 0) > 1, t)), 's': optax.adamw(cs(a.slr, a.slr), b2=.98, weight_decay=a.wd), 'g': optax.adam(cs(a.glr, 4 * a.glr), b2=.98)}, lab)); st = opt.init(Q); EM = Q
C_ = [tube(SECT[s]) for s in spk]; gradf = [jax.jit(lambda Q, b, m, k, c=c: jax.value_and_grad(loss, has_aux=True)(Q, b, m, k, True, c)) for c in C_]; ev = [jax.jit(lambda Q, b, m, c=c: loss(Q, b, m, jax.random.PRNGKey(1), False, c)[1]) for c in C_]
@jax.jit
def update(Q, EM, st, G, d):
    gr = jax.tree.map(lambda *v: sum(v) / len(v), *G); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, Q); Q = optax.apply_updates(Q, u); return Q, jax.tree.map(lambda p, q: d * p + (1 - d) * q, EM, Q), st, ok
order = []; key = jax.random.PRNGKey(a.seed); Hs = []; ls = []; bad = 0; t0 = time.time()
for n in range(a.steps + 1):
    if n % a.every == 0 or n == a.warm:
        v = {s: round(float(np.mean([float(f(EM, b, m)) for b in bs])), 4) for s, bs, m, f in zip(spk, vab, I, ev)}; Hs.append(dict(step=n, V=v, mean=round(float(np.mean(list(v.values()))), 4), train=np.round(np.nanmean(ls, 0), 3).tolist() if ls else None, s=round(time.time() - t0), bad=bad)); print(json.dumps(Hs[-1]), flush=True); ls = []
        pickle.dump(dict(SH=jax.tree.map(np.asarray, dead(EM)), spk=spk, step=n, val=Hs[-1]['mean'], args={**q['args'], **vars(a), 'noresid': False, 'sm': '7,3'}, hist=Hs), open(a.out + '/ema.pkl', 'wb')); json.dump(dict(args=vars(a), hist=Hs), open(a.out + '/log.json', 'w'))
    if n < a.steps:
        G, L = [], [float('nan')] * len(spk)
        if len(order) < (a.k or len(spk)): order += rng.permutation(len(spk)).tolist()
        now, order = order[:a.k or len(spk)], order[a.k or len(spk):]
        for j in now: key, k = jax.random.split(key); (_, l), g = gradf[j](Q, trb[j].next(), I[j], k); G.append(g); L[j] = float(l)
        Q, EM, st, ok = update(Q, EM, st, G, min(.999, (n + 1) / (n + 10))); ls.append(L); bad += not bool(ok)
        if n in (20, 120): print('step', n, round(time.time() - t0), 's', flush=True)
