"""Long training of the network of man 3 (four speakers, ten persons) in legs, with or without discriminators.   python3 train.py <out dir> <state dir> <minutes> <arm> <seed> [--steps n: at most n steps in this leg] [--hash n: only print the sum of the first n batches and their loss]
Data, engine, persons, spectral loss and HuBERT loss: those of ../../research/natural-20261222/g4four/train.py (network h1). Start: g4four/nets/h1t.pkl = man 3 of the page. New here: legs with an exact restart, four persons of a step on four cores, a rate that falls slowly with the step number, and the discriminators.
Arms (ARMS): control = the loss of h1. disc = the same + six small networks on log spectra (plansound/disctime.py: windows 4 to 128 ms), least squares and features. Both sounds get the same band (100 Hz to 7 kHz) and the same noise 50 dB under speech, so that there is no easy mark.
 w: size of the discriminator gradient at the wave over that of HuBERT, fixed one time, when the gate opens (not before step WARM; until then only the discriminators learn, so all arms of a seed are equal until there); dlr: rate of the discriminators over that of the network.
band = control + the loss for the regular and the irregular part of the voice in 5 bands (g4man/bandloss.py). period = control + the energy of these two parts in 5 bands and 5 parts of each period of the voice (r3net/net3.py cellloss), the goal inside the period. hear = control + one input: the sound picture of the recording (hear.py, HEAR.md); all else is control, also the crops, their order and the random numbers.
 Weights of band and period: extra.json, so that at the start their gradient in the network is as large as that of the spectral loss (measured, README.md).
Stop rules (docs/geckospeach-plan-sound-20261224.md 5): discriminators right in over 95 % in 2,000 steps -> their rate / 3, one time; again -> the arm stops. Loss not finite in 3 steps one after the other -> back to the last good state with half of the rate, one time; again -> stop."""
import argparse, copy, ctypes, gc, hashlib, json, os, pickle, sys, time
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../../research/natural-20261222'; sys.path[:0] = [R + '/signal', R + '/speakers', R + '/g4man']
from mnet import *
from mdata import mdata, scaled, SCALED
from hubloss import Hub
from bandloss import bandloss
from hear import BatchH, hearing, norm, picture, withear
import optax
ARMS = dict(control=None, disc=dict(w=.5, dlr=.01), discx=dict(w=1.5, dlr=.03), judge=dict(w=.5, dlr=.3), band=None, period=None, hear=None); HALF = 50000; W0 = '/home/user/wt-diff-dl/'
jax.config.update('jax_compilation_cache_dir', os.environ.get('JAXCACHE', os.path.expanduser('~/.cache/geckospeach-jax/here'))); jax.config.update('jax_persistent_cache_min_compile_time_secs', 2)
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('state'); ap.add_argument('minutes', type=float); ap.add_argument('arm', choices=list(ARMS)); ap.add_argument('seed', type=int); ap.add_argument('--steps', type=int, default=10 ** 9); ap.add_argument('--hash', type=int, default=0); ap.add_argument('--slow', action='store_true', help='the engine runs two times where one is enough (all long legs use this; without it a step is 5 to 8 % shorter, but after 150 steps the weights are not equal, and the reason is not examined)'); ap.add_argument('--open', type=float, default=.65); ap.add_argument('--shut', type=float, default=.58); ap.add_argument('--judges', default='', help='only the discriminators, the voice is frozen: name:rate:channels:made ... (judges in sound.sh)'); ap.add_argument('--warm', type=int, default=1000, help='test only: the step where the discriminators come in'); ap.add_argument('--ramp', type=int, default=500); ap.add_argument('--poison', type=int, nargs='*', default=[], help='test only: at these steps one made wave gets a value that is not finite'); ap.add_argument('--weigh', action='store_true', help='only the size of the gradients of the extra goals at the start'); ap.add_argument('--every', type=int, default=250); ap.add_argument('--grid', type=int, default=5000); ap.add_argument('--plain', action='store_true', help='no held-out loss (test)'); a = ap.parse_args(); WARM, RAMP = a.warm, a.ramp; SPAN = min(300, WARM // 2); t0 = time.time()
lr, slr, glr, drop, smc, rc, wd, off, nh, k4 = .0005, .0015, .0025, .12, .15, .01, .02, 14, 2, 4; DC = ARMS[a.arm]; SF = a.out + '/state/state.pkl'; os.makedirs(a.out + '/state', exist_ok=True); say = lambda *z: print(*z, flush=True)
spk = 'bdl,rms,slt,clb,b50,r51,r44,s33,s39,c35'.split(','); D, tr, va, te = mdata(spk[:4]); E, t2, v2, hz = scaled(spk[4:]); D |= E; tr |= t2; va |= v2; SECT |= {c: SCALED[c][2] for c in t2}
if a.arm == 'hear': z_ = norm(); [d.update(mel=picture(d, z_)) for d in D.values()]
for d in D.values(): d['x'] = np.asarray(d['x'], np.float16)
gc.collect(); ctypes.CDLL('libc.so.6').malloc_trim(0); T20 = {i[4:] for i in open(W0 + 't20.txt').read().split()}; V20 = {i[4:] for s in spk for i in va[s]}; assert len(T20) == 20 and len(V20) == 20 and not {i[4:] for s in spk for i in tr[s]} & (T20 | V20) and max(i[4:] for i in D) <= 'b0148'
rng = np.random.default_rng(a.seed); B, K = 1, 120; mk = [jnp.asarray(m) for m in masks(B, K)]; q = pickle.load(open(R + '/g4four/nets/h1t.pkl', 'rb')); assert q['spk'] == spk; Q = jax.tree.map(jnp.asarray, q['SH']); Q = {**Q, 'net': withear(Q['net'], a.seed)} if a.arm == 'hear' else Q; hear = set(spk) - {'r51'}; say(a.arm, a.seed, DC, {s: (len(tr[s]), len(va[s])) for s in spk}, 'data %.0f s' % (time.time() - t0))
def batch(ids): b = (BatchH if a.arm == 'hear' else BatchR)(D, ids, B, K, rng); b.N = int(K * 3.5); return b
trb = [batch([i for i in tr[s] for _ in range(round(len(D[i]['idx']) / 100))]) for s in spk]; vab = [batch(va[s]).all() for s in spk]
ALL = sorted(set.intersection(*[{i[4:] for i in tr[s]} for s in spk])); L20 = {ALL[i] for i in np.random.default_rng(77).choice(len(ALL), 20, False)}; lab_ = [batch([i for i in tr[s] if i[4:] in L20]).all() for s in spk]  # 20 training sentences, the same for all runs and persons: measured without dropout beside the held-out ones
I = np.eye(len(spk), dtype=np.float32)
HB = Hub(W0 + 'signal/hubert/pytorch_model.bin', W0 + 'signal/stats.npz', [7], B, K); HP = HB.P; WJ = json.load(open(R + '/g4four/weights.json')); wh = [WJ[s] if s in hear else 0. for s in spk]
def hubd(HP, y, x, ok): ok = ok.reshape(B, K); f = lambda s: HB.feats(HP, s.reshape(B, K * 160) * jnp.repeat(ok, 160, 1)); return HB.dist(f(y), jax.lax.stop_gradient(f(x)), ok)[0]
def dead(Q): return dict(Q, net={**Q['net'], 'o': Q['net']['o'].at[:, off].set(0.), 'ob': Q['net']['ob'].at[off].set(-3.5)}, s={**Q['s'], 'o': Q['s']['o'].at[:, off].set(0.)})
def sound(Q, b, mix, key, train, c):
    SH = fold(dead(Q), mix); k1, k2 = jax.random.split(key); r = net(hearing(SH['net'], b['mel']) if 'mel' in b else SH['net'], b['idx'], b['flt'], b['pr'], k1 if train else None, drop)[:, MG:-MG].reshape(B * K, -1); y, X = engine3(c, r, SH['g'], b['gci'], [k2], train, b['rel']); return r, y[0], X
def spec(y, b): fl = melfloor(b['x'], B); return specloss_(lms(b['x'], fl), lms(y, fl), mk, b['ok'], K).mean()
EXTRA = dict(band=lambda y, b: bandloss(y, b['x'], b['gci'], b['pm'])[0], period=lambda y, b: cellloss(y, b['x'], b['gci'], b['pm'])[0]); XF = EXTRA.get(a.arm); XW = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extra.json')))[a.arm] if XF and not a.weigh else 0.
def loss(Q, b, mix, key, c, gy): r, y, X = sound(Q, b, mix, key, True, c); l = spec(y, b); return l + (XW * XF(y, b) if XF else 0.) + (y * gy).sum() + smoothcost(X, B, K, smc) + rc * rawcost(r), l
def core(Q, b, mix, key, c): r, y, X = sound(Q, b, mix, key, True, c); l = spec(y, b); return y, l + (XW * XF(y, b) if XF else 0.) + smoothcost(X, B, K, smc) + rc * rawcost(r), l
hubg = jax.jit(jax.value_and_grad(lambda y, HP, b: hubd(HP, y, b['x'], b['ok']))); C_ = [tube(SECT[s]) for s in spk]
gradf = [jax.jit(lambda Q, b, m, k, gy, c=c: jax.value_and_grad(loss, has_aux=True)(Q, b, m, k, c, gy)) for c in C_]; wave = [jax.jit(lambda Q, b, m, k, c=c: sound(Q, b, m, k, True, c)[1]) for c in C_]; Z0 = jnp.zeros(B * K * 160)
fwd = [jax.jit(lambda Q, b, m, k, c=c: jax.vjp(lambda Q: core(Q, b, m, k, c), Q)) for c in C_]; back = [jax.jit(lambda v, gy: v((gy, 1., 0.))[0]) for _ in C_]  # one run of the engine, then its gradient for the sum of all goals
ev = [jax.jit(lambda Q, HP, b, m, c=c: (lambda r, y, X: jnp.stack([spec(y, b), hubd(HP, y, b['x'], b['ok'])]))(*sound(Q, b, m, jax.random.PRNGKey(1), False, c))) for c in C_]
# ---- discriminators
WS, NOISE, LEV = (64, 128, 256, 512, 1024, 2048), .08 * 10 ** -2.5, 1.
def dinit(r, C=16):
    P = []
    for w in WS: c = (2, C, C, 2 * C, 2 * C, 1); P.append([(jnp.asarray(r.normal(size=(3, 3, u, v)) / (9 * u) ** .5, jnp.float32), jnp.zeros(v)) for u, v in zip(c[:-1], c[1:])])
    return P
def dspec(x, w): h = w // 4; j = np.arange((x.shape[0] - w) // h + 1)[:, None] * h + np.arange(w); win = np.hanning(w + 1)[:-1]; f = np.fft.rfftfreq(w, 1 / 16000); m = np.flatnonzero((f >= 100) & (f <= 7000)); e = NOISE * (win ** 2).sum() ** .5; return jnp.log(jnp.abs(jnp.fft.rfft(x[j] * jnp.asarray(win, jnp.float32))[:, m[0]:m[-1] + 1]) / e + 1.)
def drun(P, x, w):
    s = dspec(x, w)[None]; f = jnp.broadcast_to(jnp.linspace(-1, 1, s.shape[2]), s.shape); h = jnp.stack([s / 3 - 1, f], -1); F = []; n = int(np.log2(w)) - 5
    for k, (u, v) in enumerate(P):
        h = jax.lax.conv_general_dilated(h, u, (2 if k in (1, 3) else 1, 2 if k < n else 1), 'SAME', dimension_numbers=('NHWC', 'HWIO', 'NHWC')) + v
        if k < len(P) - 1: h = jax.nn.leaky_relu(h, .2); F.append(h)
    return h, F
def same(x, b, key): return (x + NOISE * jax.random.normal(key, x.shape)) * jnp.repeat(b['ok'], 160)
def dl(P, x, y): o = [(drun(p, x, w)[0], drun(p, y, w)[0]) for p, w in zip(P, WS)]; return sum(jnp.mean((u - 1) ** 2) + jnp.mean(v ** 2) for u, v in o) / 6, jnp.stack([(jnp.mean(u > .5) + jnp.mean(v < .5)) / 2 for u, v in o])
def gl(y, P, x, b, key):
    y = same(y, b, key); o = 0.
    for p, w in zip(P, WS): _, fa = drun(p, x, w); u, fb = drun(p, y, w); o += jnp.mean((u - 1) ** 2) + sum(jnp.mean(jnp.abs(s - v)) for s, v in zip(fa, fb)) / len(fa)
    return o / 6
@jax.jit
def both(P, y, b, key): k1, k2 = jax.random.split(key); x = same(b['x'], b, k1); (_, acc), gd = jax.value_and_grad(dl, has_aux=True)(P, x, same(y, b, k2)); l, gy = jax.value_and_grad(gl)(y, P, x, b, k2); return gd, acc, l, gy
# right = share of the correct pieces, pair = the recording has the higher mean than our copy, gap = distance of the two means; for each of the six windows
def outs(P, x, y, ok, key): b = dict(ok=ok); k1, k2 = jax.random.split(key); x, y = same(x, b, k1), same(y, b, k2); return [(drun(p, x, w)[0], drun(p, y, w)[0]) for p, w in zip(P, WS)]
score = jax.jit(lambda P, x, y, ok, k: (lambda o: (jnp.stack([(jnp.mean(u > .5) + jnp.mean(v < .5)) / 2 for u, v in o]), jnp.stack([jnp.where(u.mean() == v.mean(), .5, u.mean() > v.mean()) for u, v in o]), jnp.stack([u.mean() - v.mean() for u, v in o])))(outs(P, x, y, ok, k)))
# ---- optimiser: the rate depends only on the step number, so that legs of any length give the same curve
cs = lambda r: lambda n: r * jnp.minimum(1., .05 + n / 100) * jnp.maximum(.05, .5 ** (n / HALF)); lab = lambda t: {k: jax.tree.map(lambda _: k, t[k]) for k in t}
opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({'net': optax.adamw(cs(lr), b2=.98, weight_decay=wd, mask=lambda t: jax.tree.map(lambda v: getattr(v, 'ndim', 0) > 1, t)), 's': optax.adamw(cs(slr), b2=.98, weight_decay=wd), 'g': optax.adam(cs(glr), b2=.98)}, lab)); dopt = optax.adam(lambda n: cs(lr)(n + 100) * (DC or dict(dlr=0))['dlr'] * 2, b1=.8, b2=.99)  # x 2: over the first rate of today's training, 0.001
fin = lambda t: jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), t, True)
@jax.jit
def update(Q, EM, st, G, d, f): gr = jax.tree.map(lambda *v: sum(v) / len(v), *G); ok = fin(gr); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); n = optax.global_norm(gr); u, st = opt.update(gr, st, Q); Q = optax.apply_updates(Q, jax.tree.map(lambda v: v * f, u)); return Q, jax.tree.map(lambda p, q: d * p + (1 - d) * q, EM, Q), st, ok, n
@jax.jit
def dupdate(P, ds, G, f): gr = jax.tree.map(lambda *v: sum(v) / len(v), *G); ok = fin(gr); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, ds = dopt.update(gr, ds, P); return optax.apply_updates(P, jax.tree.map(lambda v: v * f, u)), ds
J = lambda t: jax.tree.map(np.asarray, t); U = lambda t: jax.tree.map(jnp.asarray, t)
z = dict(Q=Q, EM=Q, st=opt.init(Q), key=jax.random.PRNGKey(a.seed), order=[], n=0, bad=0, row=0, f=1., df=1., back=0, slow=0, lam=0., rat=[], push=0., gate=0, ears=None, acc=[], Hs=[], stopped='', sec=0., leg=0, p=[[] for _ in spk])
if DC: z['P'] = dinit(np.random.default_rng(1000 + a.seed)); z['ds'] = dopt.init(z['P'])
def old():
    for f in ('state.pkl', 'before.pkl'):
        try: return pickle.load(open(a.state + '/' + f, 'rb'))
        except Exception as e: say('no state in', f, type(e).__name__)
def put(o):
    for k, v in o.items(): z[k] = U(v) if k in ('Q', 'EM', 'st', 'key', 'P', 'ds') else copy.deepcopy(v)
    rng.bit_generator.state = o['rng']; [setattr(b, 'p', list(p)) for b, p in zip(trb, o['p'])]
def keep(): o = {k: J(v) if k in ('Q', 'EM', 'st', 'key', 'P', 'ds') else copy.deepcopy(v) for k, v in z.items()}; o['rng'] = copy.deepcopy(rng.bit_generator.state); o['p'] = [list(b.p) for b in trb]; return o
def write(o, f=SF): pickle.dump(o, open(f + '.t', 'wb'), protocol=4); os.replace(f + '.t', f)
o = old()
if o and DC and not np.isfinite(o['lam']): say('the weight of the discriminators in the state is not finite (a fault of the first version, 24 December): from the start again'); o = None
if o: put(o); assert o['arm'] == a.arm and o['seed'] == a.seed; say('goes on from step', z['n'], 'leg', z['leg'])
z.update(arm=a.arm, seed=a.seed, leg=z['leg'] + 1); pool = ThreadPoolExecutor(4); n1 = z['n']
if a.hash:
    for n in range(a.hash):
        b = trb[n % 10].next(); h = hashlib.sha256(b''.join(np.asarray(b[k]).tobytes() for k in ('idx', 'x', 'ok', 'pr', 'gci', 'rel', 'flt'))).hexdigest()[:16]; v = np.asarray(ev[n % 10](Q, HP, b, I[n % 10])); say('batch', n, spk[n % 10], h, 'sums', *['%.6f' % np.abs(np.asarray(b[k], np.float64)).sum() for k in ('x', 'flt', 'pr', 'gci')], 'loss %.5f %.5f' % tuple(v))
    sys.exit()
if a.weigh:
    G = lambda t: np.concatenate([np.asarray(v).ravel() for v in jax.tree.leaves(t['net'])]); O = {k: [] for k in EXTRA}
    def two(j, bs):
        f = lambda Q, b, m, k: (lambda y: jnp.stack([spec(y, b), *[e(y, b) for e in EXTRA.values()]]))(sound(Q, b, m, k, True, C_[j])[1]); g = jax.jit(lambda Q, b, m, k: (lambda v, vjp: (v, [vjp(w)[0] for w in jnp.eye(3)]))(*jax.vjp(lambda Q: f(Q, b, m, k), Q))); R = []
        for n, b in enumerate(bs): v, u = g(Q, b, I[j], jax.random.PRNGKey(n)); u = [G(x) for x in u]; z_ = [np.linalg.norm(x) for x in u]; R.append([*z_, *[u[0] @ u[i] / z_[0] / z_[i] for i in (1, 2)], *np.asarray(v)])
        R = np.array(R); return spk[j], np.median(R[:, :3], 0), R[:, 3:].mean(0)
    A = list(pool.map(lambda j: two(j, [trb[j].next() for _ in range(10)]), range(10)))
    for s_, m, r in A: say('weigh %-4s sizes: spectral %.3f band %.3f period %.3f | cosine with spectral %.2f %.2f | losses %.3f %.3f %.3f' % (s_, *m, *r))
    m = np.median([x[1] for x in A], 0); say('WEIGH ratio spectral over band %.4f, over period %.4f' % (m[0] / m[1], m[0] / m[2])); sys.exit()
if a.judges:
    t1 = time.time(); w_ = [jax.jit(lambda Q, b, m, k, c=c: sound(Q, b, m, k, True, c)[1]) for c in C_]; NC = 60
    def crops(j, bs): return [(np.asarray(b['x'], np.float32), np.asarray(w_[j](z['Q'], b, I[j], jax.random.PRNGKey(97 * n + j)), np.float32), np.asarray(b['ok'], np.float32)) for n, b in enumerate(bs)]
    TR = [c for u in pool.map(lambda j: crops(j, [trb[j].next() for _ in range(NC)]), range(10)) for c in u]; VA = [c for u in pool.map(lambda j: crops(j, vab[j][:6]), range(10)) for c in u]
    lev = lambda i: np.median([20 * np.log10(np.sqrt((c[i] ** 2).sum() / max(1, c[2].sum() * 160)) + 1e-9) for c in TR]); say('crops %d to learn, %d held out (set V), %.0f s; level of the recordings %.1f dB, of the made sounds %.1f dB, silence after the end %.2f of the time; not finite: %d' % (len(TR), len(VA), time.time() - t1, lev(0), lev(1), 1 - np.mean([c[2].mean() for c in TR]), sum(not np.isfinite(c[1]).all() for c in TR))); TR = [c for c in TR if np.isfinite(c[1]).all()]
    MADE = dict(voice=lambda c: c[1], equal=lambda c: c[0], defect=lambda c: c[0] + .5 * np.r_[np.zeros(40, np.float32), c[0][:-40]])  # equal: must stay at chance. defect: an echo of 2.5 ms, must be found
    dgr = jax.jit(lambda P, x, y, ok, ks: jax.tree.map(lambda v: v.mean(0), jax.vmap(lambda x, y, ok, k: jax.grad(lambda P: dl(P, *(lambda k1, k2: (same(x, dict(ok=ok), k1), same(y, dict(ok=ok), k2)))(*jax.random.split(k)))[0])(P))(x, y, ok, ks)))
    def test(q):
        name, rate, C, made = q.split(':'); f = MADE[made]; P = dinit(np.random.default_rng(1000 + a.seed), int(C)); op = optax.adam(float(rate), b1=.8, b2=.99); st = op.init(P); r = np.random.default_rng(a.seed); key = jax.random.PRNGKey(a.seed); o = []
        up = jax.jit(lambda P, st, g: (lambda u, st: (optax.apply_updates(P, u), st))(*op.update(g, st, P)))
        for n in range(a.steps + 1):
            if n % 100 == 0:
                e = [score(P, c[0], f(c), c[2], jax.random.PRNGKey(5000 + i)) for i, c in enumerate(VA)]; right, pair, gap = (np.mean([np.asarray(x[i], float) for x in e], 0).round(3).tolist() for i in range(3))
                o.append(dict(step=n, right=right, pair=pair, gap=gap)); say('JUDGES', json.dumps(dict(name=name, rate=float(rate), channels=int(C), made=made, **o[-1], s=round(time.time() - t1))))
            c = [TR[i] for i in r.choice(len(TR), 4, False)]; key, k = jax.random.split(key); P, st = up(P, st, dgr(P, np.stack([u[0] for u in c]), np.stack([f(u) for u in c]), np.stack([u[2] for u in c]), jax.random.split(k, 4)))
        return dict(name=name, rate=float(rate), channels=int(C), made=made, curve=o)
    T = list(pool.map(test, a.judges.split(','))); json.dump(T, open(a.out + '/judges.json', 'w')); sys.exit()
def heldright():
    def f(j): return [score(z['P'], b['x'], jnp.nan_to_num(wave[j](z['Q'], b, I[j], jax.random.PRNGKey(31 * n + j))), b['ok'], jax.random.PRNGKey(77 * n + j)) for n, b in enumerate(vab[j][:4])]
    e = [x for u in pool.map(f, range(len(spk))) for x in u]; return [np.mean([np.asarray(x[i], float) for x in e], 0).round(3).tolist() for i in range(2)]
def held(sets=None):
    """{person: [spectral, HuBERT]} on set V. A crop with a value that is not finite is left out and counted (z['miss']); a person without any finite crop gets nan, and the readers must not take it as 0"""
    t = time.time(); R_ = list(pool.map(lambda j: np.array([np.asarray(ev[j](z['EM'], HP, b, I[j])) for b in (sets or vab)[j]]), range(len(spk)))); fi = [np.isfinite(e).all(1) for e in R_]; m = sum(int((~f).sum()) for f in fi); z['miss'] = z.get('miss', 0) + m
    r = {s: (e[f].mean(0).astype(float).round(4).tolist() if f.any() else [np.nan, np.nan]) for s, e, f in zip(spk, R_, fi)}; say('%s %.0f s, %d crops, %d not finite' % ('training sentences' if sets else 'V', time.time() - t, sum(map(len, R_)), m)); return r
def one(q):
    y_, j, bt, k, w = q; m = I[j]; h, gy, D_, y = np.nan, Z0, None, None
    if not a.slow: (y, _, l), v = fwd[j](z['Q'], bt, m, k)
    elif w or DC: y = wave[j](z['Q'], bt, m, k)
    if z['n'] in a.poison and y_ == 0: say('test: a value that is not finite at step', z['n']); y = y.at[5].set(jnp.nan)
    if w: h, g = hubg(y, HP, bt); gy = w * g
    if DC: gd, acc, dg, ga = both(z['P'], y, bt, jax.random.fold_in(k, 7)); D_ = (gd, np.asarray(acc), float(dg), float(jnp.linalg.norm(g)) * w / k4 * nh if w else np.nan, float(jnp.linalg.norm(ga))); f = z['lam'] * z['push']; gy = gy + f * ga if f else gy
    if a.slow: (_, l), g = gradf[j](z['Q'], bt, m, k, gy)
    else: g = back[j](v, gy)
    g = jax.block_until_ready(g)
    if not (np.isfinite(float(l)) and bool(fin(g))): say('NOT FINITE at step', z['n'], spk[j], dict(loss=float(l), wave=y is None or bool(jnp.isfinite(y).all()), hubert=not w or bool(jnp.isfinite(h)), discriminators=D_ is None or bool(np.isfinite(D_[2])), goal_at_the_wave=bool(jnp.isfinite(gy).all())), '- this step is not used')
    return g, float(l), float(h), D_
tr_s = time.time(); left = a.minutes * 60; ls = []; ds_ = []; gn = []; good = keep()
if a.minutes and not z['Hs'] and not a.plain: z['Hs'].append(dict(step=0, V=held(), T=held(lab_))); say(json.dumps(z['Hs'][-1]))
tt = time.time()
def log(v=None, t=None):
    r = dict(step=z['n'], train=np.round(np.nanmean(ls, (0, 1)), 4).tolist() if ls else None, grad=round(float(np.median(gn)), 3) if gn else None, bad=z['bad'], s=round(z['sec']), **({'right': np.mean([d[0] for d in ds_], 0).round(3).tolist(), 'dgen': round(float(np.nanmean([d[1] for d in ds_])), 4), 'lam': round(z['lam'], 5), 'held_right': z['ears'], 'push': round(z['push'], 3)} if ds_ else {}), **({'V': v} if v else {}), **({'T': t} if t else {})); z['Hs'].append(r); say(json.dumps(r)); ls.clear(); ds_.clear(); gn.clear()
def go(n): return n - n1 < a.steps and (time.time() - t0 < left or n - n1 < 20) and not z['stopped']
while go(z['n']):
    n = z['n']; jobs = []
    if len(z['order']) < k4: z['order'] += rng.permutation(len(spk)).tolist()
    now, z['order'] = z['order'][:k4], z['order'][k4:]
    for y_, j in enumerate(now): z['key'], k = jax.random.split(z['key']); jobs.append((y_, j, trb[j].next(), k, wh[j] * k4 / nh if y_ < nh else 0.))
    o = list(pool.map(one, jobs)); z['Q'], z['EM'], z['st'], ok, g = update(z['Q'], z['EM'], z['st'], [r[0] for r in o], min(.9998, (n + 1) / (n + 10)), z['f']); ls.append([[r[1], r[2]] for r in o]); gn.append(float(g)); ok = bool(ok) and all(np.isfinite(r[1]) for r in o); z['bad'] += not ok; z['row'] = 0 if ok else z['row'] + 1
    if DC:
        z['P'], z['ds'] = dupdate(z['P'], z['ds'], [r[3][0] for r in o], z['df']); acc = np.mean([r[3][1] for r in o], 0); ds_.append((acc, np.mean([r[3][2] for r in o]))); z['acc'].append(float(acc.mean()))
        z['push'] = min(1., max(0., z['push'] + (1 if z['gate'] else -1) / RAMP)); z['rat'] = (z['rat'] + [(r[3][3], r[3][4]) for r in o])[-4 * SPAN:]
        if (n + 1) % a.every == 0:  # the gate: the voice is pushed only by discriminators that are right on held-out sentences
            e = heldright(); m = float(np.mean(e[0])); z['ears'] = dict(right=e[0], pair=e[1], mean=round(m, 4), gate=z['gate'])
            if z['gate'] and m < a.shut: z['gate'] = 0; say('GATE shut at step', n + 1, 'held-out right %.3f' % m)
            elif not z['gate'] and m >= a.open and n + 1 >= WARM:
                if not z['lam']:  # the weight is measured one time, at the first opening; only finite sizes count
                    q_ = np.array(z['rat']); h_, d_ = (v[np.isfinite(v)] for v in q_.T); z['lam'] = float(DC['w'] * np.median(h_) / np.median(d_)); say('weight of the discriminators', z['lam'], 'sizes at the wave: HuBERT', np.median(h_), 'discriminators', np.median(d_), 'from', len(h_), len(d_), 'of', len(q_)); assert np.isfinite(z['lam']) and z['lam'] > 0
                z['gate'] = 1; say('GATE open at step', n + 1, 'held-out right %.3f' % m)
        if len(z['acc']) >= 2000:
            m, z['acc'] = float(np.mean(z['acc'])), []; say('discriminators right in the last 2,000 steps: %.3f' % m)
            if m > .95 and n >= WARM:
                if z['slow']: z['stopped'] = 'the discriminators are right in %.1f %% of 2,000 steps, also after a lower rate' % (100 * m)
                else: z['slow'], z['df'] = 1, z['df'] / 3; say('rate of the discriminators / 3')
    z['n'] = n + 1; z['sec'] += time.time() - tt; tt = time.time()
    if z['row'] >= 3:
        if z['back']: z['stopped'] = 'the loss is not finite, also after a lower rate'
        else: say('loss not finite: back to step', good['n'], 'with half of the rate'); s = z['sec']; put(good); z.update(back=1, row=0, f=z['f'] / 2, sec=s, leg=z['leg'])
        continue
    if z['n'] % a.every == 0:
        log(held() if z['n'] % a.grid == 0 else None); fine = bool(fin((z['Q'], z['EM']))) and z['row'] == 0
        if fine: good = keep(); write(good)
        tt = time.time()
    if z['n'] - n1 in (4, 20, 100): say('step', z['n'], 'after %.0f s' % (time.time() - tr_s))
steps = z['n'] - n1; v, t = (held(), held(lab_)) if not a.plain else (None, None); log(v, t)
if not (z['row'] == 0 and bool(fin((z['Q'], z['EM'])))): put({**good, 'stopped': z['stopped'], 'Hs': z['Hs']})
write(keep()); say('state written', os.path.getsize(SF), 'bytes; peak memory %.1f GB' % (__import__('resource').getrusage(__import__('resource').RUSAGE_SELF).ru_maxrss / 1e6))
pickle.dump(dict(SH=J(dead(z['EM'])), spk=spk, step=z['n'], val=(lambda u: round(float(np.mean(u)), 4) if u else None)([x[0] for x in v.values() if np.isfinite(x[0])] if v else [0.]), args={**q['args'], 'arm': a.arm, 'seed': a.seed}, hist=[]), open(a.out + '/ema.pkl', 'wb'))
clean = lambda v: {k: clean(x) for k, x in v.items()} if isinstance(v, dict) else [clean(x) for x in v] if isinstance(v, (list, tuple)) else None if isinstance(v, float) and not np.isfinite(v) else v
json.dump(clean(dict(arm=a.arm, seed=a.seed, leg=z['leg'], step=z['n'], steps_leg=steps, seconds_leg=round(time.time() - tr_s), hours=round(z['sec'] / 3600, 3), stopped=z['stopped'], lam=z['lam'], ears=z['ears'], push=z['push'], bad=z['bad'], miss=z.get('miss', 0), slow=z['slow'], back=z['back'], hist=z['Hs'])), open(a.out + '/train.json', 'w'), allow_nan=False)
