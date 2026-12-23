"""The cheap test: the mouth is fitted to the test sentence, the source comes from phones (a small network trained on the sources fitted to 48 other sentences).
  python3 cheap.py fit <id>            fit mouth (one target for each phone) and source of one sentence, voice constants of joint-net48 fixed -> ctrl/cheap/fit/<id>.pkl, wav in all/
  python3 cheap.py src                 train the source network on the 48 fits of joint-net48 -> ctrl/cheap/src.pkl
  python3 cheap.py mix <id,id>         wav: pred/ (fitted mouth, source from phones), smooth/ (fitted mouth, fitted source read at 100 Hz, no shift of pulses)"""
import sys, pickle, json, os
from net import *
import optax, soundfile as sf
R = '/home/user/wt-diff-dl/'; O = R + 'ctrl/cheap/'; c = M.Const(R + 'js/js.json'); D = pickle.load(open(R + 'ctrl/data.pkl', 'rb')); q48 = pickle.load(open(R + 'fit/joint-net48/ck.pkl', 'rb')); g48 = jax.tree.map(jnp.asarray, q48['SH']['g']); T, N, NK = 680, 560, 70; K = 342; ART = OUT[:12]; SRC = OUT[12:20]; B = bounds()
def wav(i): d = D[i]; x = d['x'] / np.abs(d['x']).max() * .5; return np.pad(x, (0, T * 80 - len(x)))
def times(i):
    g = D[i]['gci']; return np.append(g, g[-1] + .008 * np.arange(1, N - len(g) + 1)).astype(np.float32)
cmd = sys.argv[1]; [os.makedirs(O + k, exist_ok=True) for k in ('fit', 'all', 'pred', 'smooth')]
def src100(loc, g):  # fitted sources -> raw (K, 10) at 100 Hz
    t = np.arange(K) * .01; return np.stack([np.asarray(S.up({k: jnp.asarray(v) for k, v in loc['t'][k].items()}, K)) for k in SRC] + [np.interp(t, g, loc['p'][k]) for k in ('Rd', 'logA')], 1)
if cmd == 'fit':
    for i in sys.argv[2].split(','):
        if os.path.exists(O + f'fit/{i}.pkl'): continue
        x = wav(i); gci = times(i); d = D[i]; m = np.array([(a[1][0] + a[1][3]) / 2 for a in d['al']]); n = len(m); m = np.append(m, m[-1] + .1 * np.arange(1, NK - n + 1)).astype(np.float32); tm = np.minimum((m * 100).astype(int), len(d['pr']) - 1)
        P = S.init(c, 'a', T, gci); r = np.array([np.sqrt(np.mean(x[max(0, int(t * 16000) - 80):int(t * 16000) + 80] ** 2) + 1e-9) if 0 <= t * 16000 < d['dur'] * 16000 - 80 else 1e-4 for t in gci]); vo = np.pad(d['vo'], (0, N - len(d['vo']))); P['p']['logA'] = np.where(vo > 0, np.log(r) + .5, np.log(r) - 2.5).astype(np.float32)
        L = jax.tree.map(jnp.asarray, dict(t={**{k: v for k, v in P['t'].items() if k not in ART}, **{k: dict(ph=np.full(NK, S.inv(B[k][2], *B[k][:2]), np.float32), sh=np.zeros(NK, np.float32)) for k in ART}}, p=P['p'])); mj = jnp.asarray(m); gj = jnp.asarray(gci)
        tg = S.logmels(jnp.asarray(x, jnp.float32), floor=0.); FL = float(10 ** ((max(float(t.max()) for t in tg) - 62) / 10)); tg = S.logmels(jnp.asarray(x, jnp.float32), floor=FL); full = lambda L: dict(g=g48, p=L['p'], t={k: dict(v, m=mj) if 'ph' in v else v for k, v in L['t'].items()})
        def loss(L, k):
            y, X, _ = S.synth(c, 'a', full(L), gj, T, k); l = sum(jnp.mean(jnp.sqrt((u - v) ** 2 + 1)) for u, v in zip(S.logmels(y, floor=FL), tg)) / 4; p = L['p']; return l + S.smooth_cost(X, 'a') + .05 * jnp.mean((p['Rd'][1:] - p['Rd'][:-1]) ** 2) + .02 * jnp.mean(p['dt'] ** 2) + .02 * jnp.mean((p['logA'][1:] - p['logA'][:-1]) ** 2), l
        it = 750; opt = optax.chain(optax.clip_by_global_norm(5.), optax.adam(optax.join_schedules([optax.linear_schedule(.004, .04, 20), optax.cosine_decay_schedule(.04, it - 20, .03)], [20]), b2=.98)); st = opt.init(L); key = jax.random.PRNGKey(0)
        @jax.jit
        def step(L, st, k): (_, l), g = jax.value_and_grad(loss, has_aux=True)(L, k); ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), g, True); g = jax.tree.map(lambda v: jnp.where(ok, v, 0), g); u, st = opt.update(g, st); return optax.apply_updates(L, u), st, l
        for n in range(it): key, k = jax.random.split(key); L, st, l = step(L, st, k)
        y, X, _ = S.synth(c, 'a', full(L), gj, T, jax.random.PRNGKey(99)); sf.write(O + f'all/{i}.wav', np.clip(np.asarray(y)[:int(d['dur'] * 16000)], -1, 1), 16000); pickle.dump(dict(P=jax.tree.map(np.asarray, full(L)), loss=float(l), gci=gci), open(O + f'fit/{i}.pkl', 'wb')); print(i, 'loss %.3f' % float(l), flush=True)
if cmd == 'src':
    ids = [i for i in q48['loc'] if i in D]; Y = {i: np.clip(src100(q48['loc'][i], times(i)), -4.5, 4.5) for i in ids}; Yn = np.concatenate([Y[i][:len(D[i]['idx']) - 2] for i in ids]); mu, sd = Yn.mean(0), Yn.std(0) + .1; tr, va = ids[6:], ids[:6]; rng = np.random.default_rng(0); KK = 120; bt = Batch(D, tr, 8, KK, rng)
    for i in ids: D[i]['x'] = ((Y[i] - mu) / sd)  # the crop code takes the targets in place of the sound
    def crop(i, k0): d = D[i]; n = len(d['idx']); j = np.clip(np.arange(k0 - MG, k0 + KK + MG), 0, n - 1); jj = np.clip(np.arange(k0, k0 + KK), 0, n - 1); return d['idx'][j], d['flt'][j], d['pr'][j], d['x'][jj], (np.arange(KK) + k0 < n - 2).astype(np.float32)
    def batch(ids, B): z = [crop(i, int(rng.integers(-3, max(-2, len(D[i]['idx']) - KK)))) for i in rng.choice(ids, B)]; return [np.stack(v) for v in zip(*z)]
    vb = [[np.stack(v) for v in zip(*[crop(i, k) for i in va for k in (0, 110)])]]; w = init(rng, 96, out=11, planner=True)
    lvl = lambda y: jnp.stack([jnp.ones(y.shape[:2])] * 4 + [jax.nn.sigmoid(y[..., 2] * sd[2] + mu[2] + 2)] * 4 + [jax.nn.sigmoid((y[..., 9] * sd[9] + mu[9] + 5) * 2)] + [jnp.ones(y.shape[:2])], -1)
    def loss(w, b, key=None): y = net(w, *b[:3], key, .2 if key is not None else 0.)[:, MG:-MG, :10]; e = (jnp.sqrt((y - b[3]) ** 2 + .1) - .1 ** .5) * lvl(b[3]) * b[4][..., None]; return e.sum() / b[4].sum() / 10
    opt = optax.adamw(optax.cosine_decay_schedule(.003, 4000), weight_decay=.05); st = opt.init(w); step = jax.jit(lambda w, st, b, k: (lambda l, g: (lambda u: (optax.apply_updates(w, u[0]), u[1], l))(opt.update(g, st, w)))(*jax.value_and_grad(loss)(w, b, k))); vl = jax.jit(loss); key = jax.random.PRNGKey(0); best = (9, None)
    for n in range(4001):
        if n % 200 == 0:
            v = float(vl(w, vb[0])); 
            if v < best[0]: best = (v, jax.tree.map(np.asarray, w), n)
            if n % 800 == 0: print(n, 'val %.4f' % v, flush=True)
        key, k = jax.random.split(key); w, st, l = step(w, st, batch(tr, 8), k)
    print('best', best[0], best[2]); pickle.dump(dict(w=best[1], mu=mu, sd=sd), open(O + 'src.pkl', 'wb'))
if cmd == 'mix':
    z = pickle.load(open(O + 'src.pkl', 'rb')); w = jax.tree.map(jnp.asarray, z['w'])
    for i in sys.argv[2].split(','):
        f = pickle.load(open(O + f'fit/{i}.pkl', 'rb')); d = D[i]; n = len(d['idx']); j = np.minimum(np.arange(K), n - 1); y = np.asarray(net(w, d['idx'][j][None], d['flt'][j][None], d['pr'][j][None]))[0, :, :10] * z['sd'] + z['mu']; g = f['gci']
        for k, s in (('pred', y), ('smooth', src100(f['P'], g))):
            P = f['P']; P = dict(g=P['g'], t={**P['t'], **{q: dict(s1=s[:, n].astype(np.float32)) for n, q in enumerate(SRC)}}, p={q: np.interp(g, np.arange(K) * .01, s[:, 8 + n]).astype(np.float32) for n, q in enumerate(('Rd', 'logA'))}); P['p']['dt'] = np.zeros_like(g)
            u, _, _ = S.synth(c, 'a', jax.tree.map(jnp.asarray, P), jnp.asarray(g), T, jax.random.PRNGKey(99)); sf.write(O + f'{k}/{i}.wav', np.clip(np.asarray(u)[:int(d['dur'] * 16000)], -1, 1), 16000)
