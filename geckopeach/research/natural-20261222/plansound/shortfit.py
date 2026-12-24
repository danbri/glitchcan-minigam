"""Is the phase damage of the fit (P2 in damage.txt) a limit of the engine or of the goal?   python3 shortfit.py <out folder> <weight of the short windows> [steps]     then: python3 shortfit.py --score <folder> ...
Each fit goes on from fit B of ../ladder2 (all 29 tracks, constants of the voice, closures) in the training copy of the engine. No network, no judge. Four sentences of V.
Arm S: spectral loss + regular and irregular part (as fit B, without HuBERT) + distance of log spectra in windows of 4 and 8 ms, hop 1 ms: they hear inside the period (8 to 9 ms), as the short windows of a discriminator do. Arm C (control): the same steps with weight 0.
RULE, written 2026-12-24 19:51 UTC, before any number. Value: P2 excess, fast, behind the phone filter (as damage.py; fit B in the training copy: 0.050).
 Arm S at half of arm C or lower, in 4 of 4 sentences -> the engine can make this phase, and the GOAL of the training is the limit: a goal that hears inside the period comes first, no new pulse.
 Arm S over three quarters of arm C -> the engine cannot: a richer pulse first. Between: both, the goal first because it changes no page code.
Forecast [inferred]: S 0.6 of C, so 'between'."""
import sys, os, time, pickle
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../g4man', H + '/../r3net']
VS = os.environ.get('VS', 'bdl-b0126,bdl-b0143,bdl-b0146,bdl-b0147').split(','); B = '/home/user/wt-diff-dl/ladder2/fit-B/'
if sys.argv[1] == '--score':
    from lack import *
    for f in [B] + sys.argv[2:]:
        O = []
        for i in VS:
            rng = np.random.default_rng(0); wn = np.sin(np.pi * (np.arange(320) + .5) / 320); d = D[i]; x = sosfiltfilt(lp, d['x'].astype(float)); n = len(x); G = d['gci']; v = d['vo'] > 0; fx = feat(x); xr, xi = split(x, G, v); _, w0 = voiced(x, x, G, v, 'x', 'x'); y = load(f'{f}/{i}.wav', x)[0]
            fl = (xr + np.roll(xi, int(np.median(np.diff(G)) * FS))) * w0 + x * (1 - w0); q = lambda s, m, p: np.array(dist(feat(voiced(x, s, G, v, m, p)[0]), fx)); O.append(np.r_[q(y, 'x', 'y') - q(fl, 'x', 'y'), q(y, 'y', 'x') - q(fl, 'y', 'x')])
        O = np.array(O); print('%-28s P2 phase: slow %.3f fast %.3f %s | P3 size: slow %.3f fast %.3f' % (f.rstrip('/').split('/')[-1], O[:, 0].mean(), O[:, 1].mean(), np.round(O[:, 1], 3), O[:, 2].mean(), O[:, 3].mean()), flush=True)
    sys.exit()
from net3 import *
from bandloss import bandloss
import optax, soundfile as sf
out, wt = sys.argv[1], float(sys.argv[2]); N = int(sys.argv[3]) if len(sys.argv) > 3 else 300; os.makedirs(out, exist_ok=True); c = const(43); D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb'))
def short(y, x):
    o = 0.
    for w in (64, 128): j = jnp.arange((len(x) - w) // 16 + 1)[:, None] * 16 + jnp.arange(w); f = lambda s: 10 * jnp.log10(jnp.abs(jnp.fft.rfft(s[j] * jnp.hanning(w), 128)) ** 2 + 1e-4 * E0); E0 = jnp.mean(x ** 2) * w; a, b = f(y), f(x); o += jnp.mean(jnp.sqrt((a - b) ** 2 + 1) - 1)
    return o / 2
for i in VS:
    d = D[i]; n = len(d['idx']); T = 8 * ((n + 8) // 8); z = np.load(B + i + '.npz'); r0 = jnp.asarray(z['raw'][np.minimum(np.arange(T), n - 1)]); g0 = jax.tree.map(jnp.asarray, pickle.load(open(B + i + '.pkl', 'rb'))['SH']['g']); x = np.zeros(T * 160, np.float32); m = min(len(d['x']), len(x)); x[:m] = d['x'][:m]; x = jnp.asarray(x); keep = z['gci'] > .001; g = z['gci'][keep]; NG = len(g)
    k2 = d['gci'] > .001; bt = BatchR({i: d}, [i], 1, 120, np.random.default_rng(0)); bt.crop(i, 0); pm = d['pm'][k2][:NG].copy(); pm[:2] = False; pm[-4:] = False; pm = jnp.asarray(np.r_[pm, np.zeros(NG + 60 - len(pm))], jnp.float32); g = jnp.asarray(np.append(g, g[-1] + .008 * np.arange(1, 61)), jnp.float32)
    ok = jnp.asarray((np.arange(T) < n - 2).astype(np.float32)); mk = [jnp.asarray(v) for v in masks(1, T)]; rel = relpad([[p, r, 1e3, v, h, stopof(d, p)] for p, r, v, h in d['rel']]); fl = melfloor(x, 1); mx = lms(x, fl); LV = (1, 4, 16); P = dict(t={str(s): jnp.zeros((T // s + 2, 29)) for s in LV}, g=g0, dt=jnp.zeros(len(g)))
    def sound(P, key): r = r0 + sum(S.up({'s%d' % s: P['t'][str(s)]}, T) for s in LV); gg = g + 5e-4 * jnp.tanh(P['dt']); y, X = engine3(c, r, P['g'], gg, [key], False, rel); return r, gg, y[0], X
    def loss(P, key): r, gg, y, X = sound(P, key); l = specloss_(mx, lms(y, fl), mk, ok, T).mean(); b = bandloss(y, x, gg, pm)[0]; s = short(y, x) if wt else 0.; return l + .23 * b + wt * s + smoothcost(X, 1, T, .15) + .01 * rawcost(r), jnp.stack([l, b, s])
    sch = lambda lr: optax.cosine_decay_schedule(lr, N, .05); lab = lambda P: dict(t={k: 't' for k in P['t']}, g={k: 'g' for k in P['g']}, dt='d'); opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform(dict(t=optax.adam(sch(.02), b2=.98), g=optax.adam(sch(.01), b2=.98), d=optax.adam(sch(.03), b2=.98)), lab)); st = opt.init(P)
    @jax.jit
    def step(P, st, key): (_, v), gr = jax.value_and_grad(loss, has_aux=True)(P, key); f = jax.tree.reduce(lambda u, z: u & jnp.all(jnp.isfinite(z)), gr, True); gr = jax.tree.map(lambda z: jnp.where(f, z, 0), gr); u, st = opt.update(gr, st, P); return optax.apply_updates(P, u), st, v
    key = jax.random.PRNGKey(0); L = []; t0 = time.time()
    for k in range(N):
        key, q = jax.random.split(key); P, st, v = step(P, st, q); L.append(v)
        if k in (0, 9) or (k + 1) % 100 == 0: print(i, k + 1, 'spec %.3f band %.3f short %.3f' % tuple(np.mean([np.asarray(q) for q in L[-20:]], 0)), '%.0f s' % (time.time() - t0), flush=True)
    r, gg, y, _ = jax.jit(sound)(P, jax.random.PRNGKey(99)); np.savez(f'{out}/{i}.npz', raw=np.asarray(r)[:n], gci=np.asarray(gg)[:NG]); sf.write(f'{out}/{i}.wav', np.clip(np.asarray(y)[:int(d['dur'] * 16000)], -1, 1), 16000)
