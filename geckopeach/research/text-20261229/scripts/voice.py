"""One new person learns to drive the engine: the sound of Kokoro is the goal. The losses, the engine, the crops and the rates are those of ../../../ci/sound/train.py (arms hear and control), but for one person only.
  python3 voice.py <out dir> <state dir> <minutes> <arm> <seed> --data a.pkl[,b.pkl ...] --dev dev.pkl --start <net> --person bdl --sections 45 [--steps n] [--pred pred.pkl] [--every 250] [--engine rule.json]
arm hear = the network hears the picture of Kokoro's sound; direct = the old network, no picture (the control: same speech, same steps).
--pred {id: (frames, 40) in the units of hear.picture()}: pictures made by the network T; then half of the crops of these sentences hear them (arm hear only).
--data, --dev: files of person.py. --start: h1t.pkl or hear.npz (then --person says whose voice it is at the start) or ema.pkl of this program.
State: state.pkl (exact restart). Result: ema.pkl {SH, spk: ['mic'], sections, step}, train.json."""
import argparse, json, os, pickle, sys, time
from concurrent.futures import ThreadPoolExecutor
from drive import *
sys.path[:0] = [R0 + '/signal', R0 + '/speakers', R0 + '/g4man']
from net3 import BatchR
from hear import BatchH, withear
from hubloss import Hub
import optax
ap = argparse.ArgumentParser(); [ap.add_argument(k) for k in ('out', 'state')]; ap.add_argument('minutes', type=float); ap.add_argument('arm', choices=['hear', 'direct']); ap.add_argument('seed', type=int)
for k, d in dict(data='', dev='', start=TODAY, person='bdl', pred='').items(): ap.add_argument('--' + k, default=d)
for k, d in dict(sections=45, steps=10 ** 9, every=250, half=50000).items(): ap.add_argument('--' + k, type=int, default=d)
ap.add_argument('--engine', default='', help='rule.json of ../../pulse-20261229: the breath beats and the folds close with a corner, in the training and in ema.pkl'); ap.add_argument('--lr', type=float, default=.0005); a = ap.parse_args(); t0 = time.time(); os.makedirs(a.out + '/state', exist_ok=True); say = lambda *z: print(*z, flush=True)
RULE = json.load(open(a.engine)) if a.engine else None; PX = engine_px(RULE)
jax.config.update('jax_compilation_cache_dir', os.environ.get('JAXCACHE', os.path.expanduser('~/.cache/geckospeach-jax/here'))); jax.config.update('jax_persistent_cache_min_compile_time_secs', 2)
D = {}; [D.update(pickle.load(open(f, 'rb'))['D']) for f in a.data.split(',')]; tr = list(D); E = pickle.load(open(a.dev, 'rb'))['D']; va = list(E); assert not set(tr) & set(va); D |= E
if a.arm == 'hear': [d.update(mel=picture(d, Z)) for d in D.values()]
if a.pred:
    PR = {}; [PR.update(pickle.load(open(f, 'rb'))) for f in a.pred.split(',')]; n = 0
    for i, p in PR.items():
        if i in D and i in set(tr): D[i + '~'] = {**D[i], 'mel': p.astype(np.float16)}; tr.append(i + '~'); n += 1
        elif i in D: D[i + '~'] = {**D[i], 'mel': p.astype(np.float16)}
    say('pictures of T for', n, 'training sentences')
q = load(a.start); start = fold(q['SH'], [float(p == (a.person if a.person in q['spk'] else q['spk'][0])) for p in q['spk']]); n_ = start['net']
if a.arm == 'direct': n_ = {k: v for k, v in n_.items() if k not in ('ha', 'hab', 'ho')}
elif 'ha' not in n_: n_ = withear(n_, a.seed)
Q = dict(net=n_, g=start['g']); c = tube(a.sections); B, K, off, nh, k4, drop = 1, 120, 14, 2, 4, .12; rng = np.random.default_rng(a.seed); mk = [jnp.asarray(m) for m in masks(B, K)]
def batch(ids): b = (BatchH if a.arm == 'hear' else BatchR)(D, ids, B, K, rng); b.N = int(K * 3.5); return b
TR = batch([i for i in tr for _ in range(max(1, round(len(D[i]['idx']) / 100)))]); VA = batch(va).all(); VP = batch([i + '~' for i in va if i + '~' in D]).all() if a.pred else []
HB = Hub(W0 + 'signal/hubert/pytorch_model.bin', W0 + 'signal/stats.npz', [7], B, K); HP = HB.P; WH = json.load(open(R0 + '/g4four/weights.json')).get(a.person, 8.6)
def hubd(HP, y, x, ok): ok = ok.reshape(B, K); f = lambda s: HB.feats(HP, s.reshape(B, K * 160) * jnp.repeat(ok, 160, 1)); return HB.dist(f(y), jax.lax.stop_gradient(f(x)), ok)[0]
dead = lambda Q: dict(Q, net={**Q['net'], 'o': Q['net']['o'].at[:, off].set(0.), 'ob': Q['net']['ob'].at[off].set(-3.5)})
def sound(Q, b, key, train): SH = dead(Q); k1, k2 = jax.random.split(key); r = net(hearing(SH['net'], b['mel']) if 'mel' in b else SH['net'], b['idx'], b['flt'], b['pr'], k1 if train else None, drop)[:, MG:-MG].reshape(B * K, -1); y, X = engine3(c, r, SH['g'], b['gci'], [k2], train, b['rel'], PX); return r, y[0], X
def spec(y, b): fl = melfloor(b['x'], B); return specloss_(lms(b['x'], fl), lms(y, fl), mk, b['ok'], K).mean()
def core(Q, b, key): r, y, X = sound(Q, b, key, True); l = spec(y, b); return y, l + smoothcost(X, B, K, .15) + .01 * rawcost(r), l
fwd = jax.jit(lambda Q, b, k: jax.vjp(lambda Q: core(Q, b, k), Q)); back = jax.jit(lambda v, gy: v((gy, 1., 0.))[0]); hubg = jax.jit(jax.value_and_grad(lambda y, HP, b: hubd(HP, y, b['x'], b['ok']))); Z0 = jnp.zeros(B * K * 160)
ev = jax.jit(lambda Q, HP, b: (lambda r, y, X: jnp.stack([spec(y, b), hubd(HP, y, b['x'], b['ok'])]))(*sound(Q, b, jax.random.PRNGKey(1), False)))
cs = lambda r: lambda n: r * jnp.minimum(1., .05 + n / 100) * jnp.maximum(.05, .5 ** (n / a.half)); lab = lambda t: {k: jax.tree.map(lambda _: k, t[k]) for k in t}
opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({'net': optax.adamw(cs(a.lr), b2=.98, weight_decay=.02, mask=lambda t: jax.tree.map(lambda v: getattr(v, 'ndim', 0) > 1, t)), 'g': optax.adam(cs(.0025), b2=.98)}, lab)); fin = lambda t: jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), t, True)
@jax.jit
def update(Q, EM, st, G, d): gr = jax.tree.map(lambda *v: sum(v) / len(v), *G); ok = fin(gr); gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr); u, st = opt.update(gr, st, Q); Q = optax.apply_updates(Q, u); return Q, jax.tree.map(lambda p, q: d * p + (1 - d) * q, EM, Q), st, ok
J_, U = (lambda t: jax.tree.map(np.asarray, t)), (lambda t: jax.tree.map(jnp.asarray, t)); z = dict(Q=Q, EM=Q, st=opt.init(Q), key=jax.random.PRNGKey(a.seed), n=0, bad=0, sec=0., Hs=[], leg=0); SF = '/state.pkl'
if os.path.exists(a.state + SF): o = pickle.load(open(a.state + SF, 'rb')); assert o['arm'] == a.arm; z.update({k: U(v) if k in ('Q', 'EM', 'st', 'key') else v for k, v in o.items() if k in z}); rng.bit_generator.state = o['rng']; TR.p = list(o['p']) if o['np'] == len(TR.ids if hasattr(TR, 'ids') else tr) else TR.p; say('goes on from step', z['n'])
z['leg'] += 1; pool = ThreadPoolExecutor(4)
def held(S): e = np.array(list(pool.map(lambda b: np.asarray(ev(z['EM'], HP, b)), S))); f = np.isfinite(e).all(1); return [round(float(v), 4) for v in e[f].mean(0)] + [int((~f).sum())]
def write(): o = {k: J_(v) if k in ('Q', 'EM', 'st', 'key') else v for k, v in z.items()}; o.update(arm=a.arm, rng=rng.bit_generator.state, p=list(TR.p), np=len(tr)); pickle.dump(o, open(a.out + '/state' + SF + '.t', 'wb'), protocol=4); os.replace(a.out + '/state' + SF + '.t', a.out + '/state' + SF); s = J_(dead(z['EM'])); pickle.dump(dict(SH=dict(net=s['net'], s={k: np.zeros((1, *s['net'][b].shape), np.float32) for k, b in BIAS.items()}, g={k: v[None] for k, v in s['g'].items()}), spk=['mic'], sections=a.sections, step=z['n'], arm=a.arm, **(dict(engine=RULE) if RULE else {})), open(a.out + '/ema.pkl', 'wb'), protocol=4)
def one(q):
    y_, bt, k = q; (y, _, l), v = fwd(z['Q'], bt, k); h, gy = np.nan, Z0
    if y_ < nh: h, g = hubg(y, HP, bt); gy = WH * k4 / nh * g
    return jax.block_until_ready(back(v, gy)), float(l), float(h)
say(a.arm, 'values', sum(v.size for v in jax.tree.leaves(Q['net'])), 'sentences', len(tr), '%.1f min' % (sum(D[i]['dur'] for i in tr) / 60), 'dev', len(va), 'data %.0f s' % (time.time() - t0)); n1, ls, tt = z['n'], [], time.time()
if not z['Hs']: z['Hs'].append(dict(step=0, dev=held(VA), **({'dev_T': held(VP)} if VP else {}))); say(json.dumps(z['Hs'][-1])); tt = time.time()
while z['n'] - n1 < a.steps and time.time() - t0 < a.minutes * 60:
    jobs = []
    for y_ in range(k4): z['key'], k = jax.random.split(z['key']); jobs.append((y_, TR.next(), k))
    o = list(pool.map(one, jobs)); good = all(np.isfinite(r[1]) for r in o); G_ = [r[0] for r in o]; z['Q'], z['EM'], z['st'], ok = update(z['Q'], z['EM'], z['st'], G_, min(.9998, (z['n'] + 1) / (z['n'] + 10))); z['bad'] += not (bool(ok) and good); ls.append([r[1:] for r in o]); z['n'] += 1; z['sec'] += time.time() - tt; tt = time.time()
    if z['n'] % a.every == 0:
        r = dict(step=z['n'], train=np.round(np.nanmean(ls, (0, 1)), 4).tolist(), dev=held(VA), **({'dev_T': held(VP)} if VP else {}), bad=z['bad'], s=round(z['sec'])); z['Hs'].append(r); say(json.dumps(r)); ls = []; write(); tt = time.time()
z['Hs'].append(dict(step=z['n'], dev=held(VA), **({'dev_T': held(VP)} if VP else {}), s=round(z['sec']))); say(json.dumps(z['Hs'][-1])); write()
json.dump(dict(arm=a.arm, seed=a.seed, step=z['n'], bad=z['bad'], hours=round(z['sec'] / 3600, 3), sentences=len(tr), minutes=round(sum(D[i]['dur'] for i in tr) / 60, 1), sections=a.sections, person=a.person, hist=z['Hs']), open(a.out + '/train.json', 'w')); say('end', z['n'], 'steps')
