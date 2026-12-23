"""Train the controller through the differentiable engine; nothing of a test sentence is fitted.
  python3 ctrl.py <js.json> <data.pkl> <out dir> --ntrain n --steps n [...]     data: cdata.py
Split: test = T20 (t20.txt), val = the last 20 usable sentences that are not in T20, train = the first n of the rest. Every --every steps: held-out loss, the best values are kept (out/best.pkl)."""
import argparse, json, os, pickle, time
import numpy as np
from net import *
import optax, soundfile as sf, critic as C
ap = argparse.ArgumentParser(); ap.add_argument('js'); ap.add_argument('data'); ap.add_argument('out'); ap.add_argument('--ntrain', type=int, default=48); ap.add_argument('--steps', type=int, default=3000); ap.add_argument('--h', type=int, default=192); ap.add_argument('--lr', type=float, default=.002); ap.add_argument('--glr', type=float, default=.01)
ap.add_argument('--wd', type=float, default=.02); ap.add_argument('--drop', type=float, default=.1); ap.add_argument('--B', type=int, default=4); ap.add_argument('--K', type=int, default=120); ap.add_argument('--every', type=int, default=250); ap.add_argument('--start'); ap.add_argument('--seed', type=int, default=0); ap.add_argument('--noresid', action='store_true'); ap.add_argument('--noplanner', action='store_true'); ap.add_argument('--sm', default='7,3'); ap.add_argument('--smc', type=float, default=.15); ap.add_argument('--adv', type=float, default=0., help='weight of the critic (critic.py); with --start'); ap.add_argument('--fm', type=float, default=2.); ap.add_argument('--dlr', type=float, default=.0004); ap.add_argument('--keep', type=int, default=0, help='also save the values every n steps'); ap.add_argument('--extra', action='store_true', help='more constants of the voice (net.extras)'); ap.add_argument('--dn', type=float, default=0., help='noise (dB) on the log-mels that the critic sees'); ap.add_argument('--wide', action='store_true', help='29 outputs (net.widen)'); ap.add_argument('--long', action='store_true', help='also train on the sentences over 3.4 s; each sentence comes as often as it is long'); ap.add_argument('--dwarm', type=int, default=200)
def split(D, U, n, B='/home/user/wt-diff-dl/'): te = open(B + 't20.txt').read().split(); r = [i for i in U if i in D and i not in te]; return r[:-20][:n], r[-20:], te
if __name__ == '__main__':
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True); c = M.Const(a.js); D = pickle.load(open(a.data, 'rb')); U = json.load(open(os.path.dirname(a.data) + '/usable.json')); tr, va, te = split(D, U, a.ntrain); tr = tr + ([i for i in D if i not in U] if a.long else []); assert not set(tr) & set(va + te); print('speech for the training: %.1f minutes' % (sum(D[i]['dur'] for i in tr) / 60)); trw = [i for i in tr for _ in range(round(len(D[i]['idx']) / 100))] if a.long else tr; print(len(tr), 'train', len(va), 'val', len(te), 'test', vars(a), flush=True); rng = np.random.default_rng(a.seed); B, K = a.B, a.K; SMW = tuple(int(v) for v in a.sm.split(','))
    G0 = dict(rp=jnp.float32(S.inv(.45, .2, 1.3)), length=jnp.float32(0.), bar=jnp.float32(0.), floor=jnp.float32(-1.), eq=jnp.zeros(6)); SH = dict(net=init(rng, a.h, planner=not a.noplanner), g=G0)
    if a.start: SH = jax.tree.map(jnp.asarray, pickle.load(open(a.start, 'rb'))['SH'])
    if a.extra and 'w0' not in SH['g']: SH['g'] = extras(rng, SH['g'])
    if a.wide and SH['net']['ob'].shape[0] == 22: SH['net'] = widen(SH['net'], rng)
    mk = [jnp.asarray(m) for m in masks(B, K)]; trb = Batch(D, trw, B, K, rng); vab = Batch(D, va, B, K, rng).all(); kw = dict(sm=SMW, resid=not a.noresid)
    def loss(SH, b, key, train, DP=None, aw=0.):
        k1, k2 = jax.random.split(key); r = net(SH['net'], b['idx'], b['flt'], b['pr'], k1 if train else None, a.drop, **kw)[:, MG:-MG].reshape(B * K, -1); y, X = (fast if train else engine_any)(c, r, SH["g"], b["gci"], k2); fl = melfloor(b['x'], B); mx, my = lms(b['x'], fl), lms(y, fl); l = specloss_(mx, my, mk, b['ok'], K); r_ = l.mean() + smoothcost(X, B, K, a.smc)
        if DP is None: return r_, l
        ph = FVJ[b['idx'][:, MG:-MG, 2].reshape(-1)]; nz = lambda q, k: [u + a.dn * jax.random.normal(jax.random.fold_in(k, j), u.shape) for j, u in enumerate(q)]; kk = jax.random.split(jax.random.fold_in(key, 3)); mx, my = nz(mx, kk[0]), nz(my, kk[1]); ga, fm = C.g_loss(DP, mx, my, ph); return r_ + aw * (ga + a.fm * fm), (l, jax.lax.stop_gradient((mx, my, ph)), ga, fm)
    if a.adv: DP0 = C.init(rng); dopt = optax.chain(optax.clip_by_global_norm(5.), optax.adam(a.dlr, b1=.5, b2=.98)); ds = dopt.init(DP0)
    @jax.jit
    def astep(SH, st, DP, ds, b, key, aw):
        (_, (l, m, ga, fm)), gr = jax.value_and_grad(loss, has_aux=True)(SH, b, key, True, DP, aw); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, SH); dl, dg = jax.value_and_grad(C.d_loss)(DP, *m); dg = jax.tree.map(lambda v: jnp.where(ok, v, 0), dg); w, ds = dopt.update(dg, ds); return optax.apply_updates(SH, u), st, optax.apply_updates(DP, w), ds, l, ok, jnp.stack([ga, fm, dl])
    lab = lambda t: {'net': jax.tree.map(lambda _: 'n', t['net']), 'g': jax.tree.map(lambda _: 'g', t['g'])}
    sch = lambda lr: optax.join_schedules([optax.linear_schedule(.05 * lr, lr, 100), optax.cosine_decay_schedule(lr, a.steps - 100, .05)], [100]); wdm = lambda t: {k: k in 'fecabo' and v.ndim > 1 for k, v in t.items()}
    opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({'n': optax.adamw(sch(a.lr), b2=.98, weight_decay=a.wd, mask=lambda t: jax.tree.map(lambda v: getattr(v, 'ndim', 0) > 1, t)), 'g': optax.adam(sch(a.glr), b2=.98)}, lab)); st = opt.init(SH)
    @jax.jit
    def step(SH, st, b, key):
        (_, l), gr = jax.value_and_grad(loss, has_aux=True)(SH, b, key, True); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, SH); return optax.apply_updates(SH, u), st, l, ok
    ev = jax.jit(lambda SH, b, key: loss(SH, b, key, False)[1]); key = jax.random.PRNGKey(a.seed); H = []; best = 9e9; ls = []; bad = 0; DP = DP0 if a.adv else None; als = []; t0 = time.time()
    for n in range(a.steps + 1):
        if n % a.every == 0:
            v = np.mean([np.asarray(ev(SH, b, jax.random.PRNGKey(1))) for b in vab], 0); H.append(dict(step=n, val=round(float(v.mean()), 4), parts=[round(float(q), 3) for q in v], train=round(float(np.mean(ls)), 4) if ls else None, s=round(time.time() - t0))); print(json.dumps(H[-1]), 'bad', bad, np.round(np.mean(als, 0), 3).tolist() if als else '', flush=True); ls = []; als = []
            if a.keep and n % a.keep == 0: pickle.dump(dict(SH=jax.tree.map(np.asarray, SH), step=n, val=float(v.mean()), args=vars(a), hist=H), open(a.out + f'/s{n}.pkl', 'wb'))
            if v.mean() < best: best = v.mean(); pickle.dump(dict(SH=jax.tree.map(np.asarray, SH), step=n, val=float(best), args=vars(a), hist=H), open(a.out + '/best.pkl', 'wb'))
        if n < a.steps: key, k = jax.random.split(key); 
        if n < a.steps and a.adv: SH, st, DP, ds, l, ok, q = astep(SH, st, DP, ds, trb.next(), k, a.adv * min(1., max(0., (n - a.dwarm) / 500.))); als.append(np.asarray(q))
        elif n < a.steps: SH, st, l, ok = step(SH, st, trb.next(), k)
        if n < a.steps: ls.append(float(l.mean())); bad += not bool(ok)
    json.dump(dict(args=vars(a), hist=H, train=tr, val=va), open(a.out + '/log.json', 'w'))
