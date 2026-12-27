"""Training of the network for several speakers (../speakers/mtrain.py, mnet.py) with HuBERT in the loss (../signal/hubloss.py).
  python3 train.py <out dir> --start <m3.pkl> --steps n --seed s [--hub] [--hear bdl,rms,...] [--b 1 --k 4] [--weigh]      without --hub: the control (same persons, crops and random numbers)
Weight of the speech model: one number for each person, so that the two gradients in the shared network have the same size (weights.json, written by --weigh). In a step the speech model hears 2 of the 4 persons (time). --hear: the persons whose recordings the speech model hears; the others keep the old loss only.
Result: out/ema.pkl = mean of the last weights (no choice by loss). out/state.pkl: all of the state, every --every steps; the program goes on from it."""
import argparse, json, pickle, time, os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../signal', H + '/../speakers']
from mnet import *
from mdata import mdata, scaled, SCALED
from hubloss import Hub
import optax
HERE = os.path.dirname(os.path.abspath(__file__))  # (H is another folder after the imports)
jax.config.update('jax_compilation_cache_dir', '/home/user/wt-diff-dl/g4four/cache'); jax.config.update('jax_persistent_cache_min_compile_time_secs', 5)
S0 = '/home/user/wt-diff-dl/signal/'; ALL = 'bdl,rms,slt,clb,b50,r51,r44,s33,s39,c35'
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--start', default=H + '/../speakers/nets/m3.pkl'); ap.add_argument('--steps', type=int, default=3000); ap.add_argument('--seed', type=int, default=0); ap.add_argument('--hub', action='store_true'); ap.add_argument('--hear', default='bdl,rms,slt,clb'); ap.add_argument('--b', type=int, default=1); ap.add_argument('--k', type=int, default=4); ap.add_argument('--nh', type=int, default=2, help='of the k persons of a step the speech model hears so many, with the weight x k / nh'); ap.add_argument('--weigh', action='store_true'); ap.add_argument('--every', type=int, default=500)
ap.add_argument('--lr', type=float, default=.001); ap.add_argument('--slr', type=float, default=.003); ap.add_argument('--glr', type=float, default=.005); ap.add_argument('--drop', type=float, default=.12); ap.add_argument('--smc', type=float, default=.15); ap.add_argument('--rc', type=float, default=.01); ap.add_argument('--wd', type=float, default=.02); ap.add_argument('--off', type=int, default=14); a = ap.parse_args()
os.makedirs(a.out, exist_ok=True); spk = ALL.split(','); D, tr, va, te = mdata(spk[:4]); E, t2, v2, hz = scaled(spk[4:]); D |= E; tr |= t2; va |= v2; SECT |= {c: SCALED[c][2] for c in t2}
for d in D.values(): d['x'] = np.asarray(d['x'], np.float16)  # memory
import ctypes, gc; gc.collect(); ctypes.CDLL('libc.so.6').malloc_trim(0)
T_ = {i[4:] for s in spk[:4] for i in va[s] + te[s]}; assert not {i[4:] for s in spk for i in tr[s]} & T_ and max(i[4:] for i in D) <= 'b0148'
rng = np.random.default_rng(a.seed); B, K = a.b, 120; mk = [jnp.asarray(m) for m in masks(B, K)]; q = pickle.load(open(a.start, 'rb')); assert q['spk'] == spk; Q = jax.tree.map(jnp.asarray, q['SH']); hear = a.hear.split(','); print(vars(a), {s: (len(tr[s]), len(va[s])) for s in spk}, flush=True)
def batch(ids): b = BatchR(D, ids, B, K, rng); b.N = int(max(B, 1) * K * 3.5); return b
trb = [batch([i for i in tr[s] for _ in range(round(len(D[i]['idx']) / 100))]) for s in spk]; vab = [batch(va[s]).all() for s in spk]; I = np.eye(len(spk), dtype=np.float32)
HB = Hub(S0 + 'hubert/pytorch_model.bin', S0 + 'stats.npz', [7], B, K); HP = HB.P
def hubd(HP, y, x, ok, n): ok = ok.reshape(B, K)[:n]; f = lambda s: HB.feats(HP, s.reshape(B, K * 160)[:n] * jnp.repeat(ok, 160, 1)); return HB.dist(f(y), jax.lax.stop_gradient(f(x)), ok)[0]
def dead(Q): j = a.off; return dict(Q, net={**Q['net'], 'o': Q['net']['o'].at[:, j].set(0.), 'ob': Q['net']['ob'].at[j].set(-3.5)}, s={**Q['s'], 'o': Q['s']['o'].at[:, j].set(0.)})
def sound(Q, b, mix, key, train, c):
    SH = fold(dead(Q), mix); k1, k2 = jax.random.split(key); r = net(SH['net'], b['idx'], b['flt'], b['pr'], k1 if train else None, a.drop)[:, MG:-MG].reshape(B * K, -1); y, X = engine3(c, r, SH['g'], b['gci'], [k2], train, b['rel']); return r, y[0], X
def spec(y, b): fl = melfloor(b['x'], B); return specloss_(lms(b['x'], fl), lms(y, fl), mk, b['ok'], K).mean()
WJ = json.load(open(HERE + '/weights.json')) if a.hub else {}; wh = [WJ.get(s, 0.) if a.hub and s in hear else 0. for s in spk]
def loss(Q, b, mix, key, c, gy):  # gy: the gradient of the speech model at our wave (hubg), 0 = does not hear
    r, y, X = sound(Q, b, mix, key, True, c); l = spec(y, b); return l + (y * gy).sum() + smoothcost(X, B, K, a.smc) + a.rc * rawcost(r), l
hubg = jax.jit(jax.value_and_grad(lambda y, HP, b: hubd(HP, y, b['x'], b['ok'], 1)))  # one graph for all persons
C_ = [tube(SECT[s]) for s in spk]
if a.weigh:  # size and direction of the two gradients in the shared network, 12 crops of each person
    def two(Q, HP, b, mix, key, c):
        f = lambda Q: (lambda r, y, X: jnp.stack([spec(y, b), hubd(HP, y, b['x'], b['ok'], B)]))(*sound(Q, b, mix, key, True, c)); v, vjp = jax.vjp(f, Q); return v, vjp(jnp.array([1., 0.]))[0]['net'], vjp(jnp.array([0., 1.]))[0]['net']
    G = lambda t: np.concatenate([np.asarray(v).ravel() for v in jax.tree.leaves(t)]); M, O = {}, {}
    for j, s in enumerate(spk):
        t0 = time.time(); f = jax.jit(lambda Q, HP, b, m, k, c=C_[j]: two(Q, HP, b, m, k, c)); R, m, V = [], [0., 0.], []
        for n in range(12): v, u, w = f(Q, HP, trb[j].next(), I[j], jax.random.PRNGKey(n)); u, w = G(u), G(w); m = [m[0] + u / 12, m[1] + w / 12]; R.append([np.linalg.norm(u), np.linalg.norm(w), u @ w / np.linalg.norm(u) / np.linalg.norm(w)]); V.append(np.asarray(v))
        M[s] = m; R = np.array(R); O[s] = round(float(np.median(R[:, 0]) / np.median(R[:, 1])), 2); print('%s size: spectral %.2f speech model %.2f ratio %.2f cosine in one step %.2f; losses %s (%.0f s)' % (s, *np.median(R[:, :2], 0), O[s], R[:, 2].mean(), np.mean(V, 0).round(3), time.time() - t0), flush=True)
        np.savez(a.out + '/means.npz', **{k: np.stack(v) for k, v in M.items()})
    json.dump(O, open(HERE + '/weights.json', 'w')); cos = lambda u, v: float(u @ v / np.linalg.norm(u) / np.linalg.norm(v))
    for n, t in enumerate(('spectral', 'speech model')):
        print(t, 'cosine of the mean gradients'); [print('  %-4s' % s, ' '.join('%5.2f' % cos(M[s][n], M[r][n]) for r in spk)) for s in spk]
    sys.exit()
lab = lambda t: {k: jax.tree.map(lambda _: k, t[k]) for k in t}; cs = lambda lr: optax.join_schedules([optax.linear_schedule(.05 * lr, lr, 100), optax.cosine_decay_schedule(lr, a.steps - 100, .05)], [100])
opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({'net': optax.adamw(cs(a.lr), b2=.98, weight_decay=a.wd, mask=lambda t: jax.tree.map(lambda v: getattr(v, 'ndim', 0) > 1, t)), 's': optax.adamw(cs(a.slr), b2=.98, weight_decay=a.wd), 'g': optax.adam(cs(a.glr), b2=.98)}, lab)); st = opt.init(Q); EM = Q
gradf = [jax.jit(lambda Q, b, m, k, gy, c=c: jax.value_and_grad(loss, has_aux=True)(Q, b, m, k, c, gy)) for c in C_]; wave = [jax.jit(lambda Q, b, m, k, c=c: sound(Q, b, m, k, True, c)[1]) for c in C_]; Z0 = jnp.zeros(B * K * 160)
ev = [jax.jit(lambda Q, HP, b, m, c=c: (lambda r, y, X: jnp.stack([spec(y, b), hubd(HP, y, b['x'], b['ok'], B)]))(*sound(Q, b, m, jax.random.PRNGKey(1), False, c))) for c in C_]
@jax.jit
def update(Q, EM, st, G, d):
    gr = jax.tree.map(lambda *v: sum(v) / len(v), *G); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, Q); Q = optax.apply_updates(Q, u); return Q, jax.tree.map(lambda p, q: d * p + (1 - d) * q, EM, Q), st, ok
order = []; key = jax.random.PRNGKey(a.seed); Hs = []; ls = []; bad = 0; n0 = 0; t0 = time.time(); sf_ = a.out + '/state.pkl'
if os.path.exists(sf_): z = pickle.load(open(sf_, 'rb')); Q, EM, st, key = jax.tree.map(jnp.asarray, (z['Q'], z['EM'], z['st'], z['key'])); order, Hs, bad, n0 = z['order'], z['Hs'], z['bad'], z['n']; rng.bit_generator.state = z['rng']; t0 -= Hs[-1]['s']; print('goes on from step', n0, flush=True)
for n in range(n0, a.steps + 1):
    if n % a.every == 0 and not (n == n0 and n0):
        if n in (0, a.steps): v = {s: np.mean([np.asarray(f(EM, HP, b, m)) for b in bs], 0).round(4).tolist() for s, bs, m, f in zip(spk, vab, I, ev)}; [f.clear_cache() for f in ev]; gc.collect(); ctypes.CDLL('libc.so.6').malloc_trim(0)
        else: v = None
        Hs.append(dict(step=n, V=v, train=np.round(np.nanmean(ls, 0), 3).tolist() if ls else None, s=round(time.time() - t0), bad=bad)); print(json.dumps(Hs[-1]), flush=True); ls = []; J = lambda t: jax.tree.map(np.asarray, t)
        pickle.dump(dict(SH=J(dead(EM)), spk=spk, step=n, val=round(float(np.mean([x[0] for x in (v or next(h['V'] for h in Hs[::-1] if h['V'])).values()])), 4), args={**q['args'], **vars(a)}, hist=Hs), open(a.out + '/ema.pkl', 'wb')); json.dump(dict(args=vars(a), hist=Hs), open(a.out + '/log.json', 'w'))
        pickle.dump(dict(Q=J(Q), EM=J(EM), st=J(st), key=np.asarray(key), order=order, Hs=Hs, bad=bad, n=n, rng=rng.bit_generator.state), open(sf_ + '.t', 'wb')); os.replace(sf_ + '.t', sf_)
    if n < a.steps:
        G, L = [], [[float('nan')] * 2] * len(spk)
        if len(order) < a.k: order += rng.permutation(len(spk)).tolist()
        now, order = order[:a.k], order[a.k:]
        for z, j in enumerate(now):
            key, k = jax.random.split(key); bt = trb[j].next(); w = wh[j] * a.k / a.nh if a.hub and z < a.nh else 0.; h, gy = hubg(wave[j](Q, bt, I[j], k), HP, bt) if w else (np.nan, Z0); (_, l), g = gradf[j](Q, bt, I[j], k, w * gy if w else Z0); G.append(g); L[j] = [float(l), float(h)]
        Q, EM, st, ok = update(Q, EM, st, G, min(.999, (n + 1) / (n + 10))); ls.append(L); bad += not bool(ok)
        if n - n0 in (20, 120, 220): print('step', n, round(time.time() - t0), 's', flush=True)
