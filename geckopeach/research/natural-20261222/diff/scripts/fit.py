"""Fit one sentence in one space with Adam.
  python3 fit.py <js.json> <wav> <out prefix> --cond a|b|c|d [--start neutral|<npz of another fit>|random] [--seed n] [--iters n]
Writes <prefix>.wav (16 kHz) and <prefix>.npz (raw parameters, decoded tracks, areas, loss)."""
import argparse, json, os, sys, time, pickle
import numpy as np, soundfile as sf
import jax, jax.numpy as jnp, optax
import model as M, synth as S, epochs as E
jax.config.update('jax_compilation_cache_dir', os.environ.get('JAXCACHE', '/home/user/wt-diff-dl/jaxcache')); jax.config.update('jax_persistent_cache_min_compile_time_secs', 2)

ap = argparse.ArgumentParser()
ap.add_argument('js'); ap.add_argument('wav'); ap.add_argument('out')
ap.add_argument('--cond', default='a'); ap.add_argument('--start', default='neutral'); ap.add_argument('--seed', type=int, default=0)
ap.add_argument('--iters', type=int, default=400); ap.add_argument('--lr', type=float, default=.04); ap.add_argument('--frames', type=int, default=680, help='all sentences get this length (5 ms frames), so one compiled step serves all')
ap.add_argument('--sm', type=float, default=.15)
ap.add_argument('--live', action='store_true', help='voice constants of the live man, not fitted: tract length, return phase, voice bar, noise floor; no equaliser')
ap.add_argument('--plan', help='<tracks-B.json>:<id>: the articulators and the velum of the planner, not fitted (all sources are fitted)')
ap.add_argument('--free', action='store_true', help='with --plan: only the start')
ap.add_argument('--targets', help='<ref.json>:<id>: the articulators, velum and lateral port have ONE target for each phone, with a fitted time (a planner with the best targets); the sources stay free')
ap.add_argument('--per', type=int, default=1, help='with --targets: targets for each phone')
ap.add_argument('--srctargets', type=int, default=0, help='with --targets: the noise tracks, Rd and the pulse level also have this number of targets for each phone; no fitted shift of single pulses')
ap.add_argument('--fixlen', action='store_true', help='do not fit the tract length: <js.json> is then the tract of this speaker with a whole number of sections (tract/consts.mjs), so the live engine can make the same tube')
a = ap.parse_args()
S.SM = a.sm


def load16(p):
    x, fs = sf.read(p)
    if fs != 16000:
        from scipy.signal import resample_poly
        x = resample_poly(x, 1, fs // 16000)
    return x / np.abs(x).max() * .5


c = M.Const(a.js)
S.COM['place'] = tuple((v + .5) / 43 * c.n - .5 for v in S.COM['place'])  # places of the hiss are sections of the 43-section tract
x = load16(a.wav)
gci, vo, f0, _ = E.epochs(x)
T, N, dur = a.frames, 560, len(x)
assert dur <= T * 80, 'sentence too long'
x = np.pad(x, (0, T * 80 - dur))
gci = np.append(gci, gci[-1] + .008 * np.arange(1, N - len(gci) + 1)); vo = np.pad(vo, (0, N - len(vo)))
g = jnp.asarray(gci, jnp.float32)
rng = np.random.default_rng(a.seed)
if a.start in ('neutral', 'random'):
    P = S.init(c, a.cond, T, gci, rng, spread=.8 if a.start == 'random' else 0)
    # level of each pulse from the energy of the signal round it
    r = np.array([np.sqrt(np.mean(x[max(0, int(t * 16000) - 80):int(t * 16000) + 80] ** 2) + 1e-9) if 0 <= t * 16000 < len(x) - 80 else 1e-4 for t in gci])
    P['p']['logA'] = np.where(vo > 0, np.log(r) + .5, np.log(r) - 2.5).astype(np.float32)
else:
    Q = pickle.load(open(a.start, 'rb'))
    P = S.init(c, a.cond, T, gci)
    dst, src = P, Q['P']
    for grp in ('t', 'g', 'p'):
        for k in dst[grp]:
            if k in src[grp]: dst[grp][k] = src[grp][k]
    if a.cond != 'a' and Q['cond'] == 'a':  # the areas of space a as the start of b
        u, lo, hi = S.limits_b(c)
        d = np.sqrt(np.maximum(np.asarray(Q['A']), 0))
        K = T // 2 + 2
        d = d[np.minimum(np.arange(K) * 2, len(d) - 1)]
        d = np.stack([np.interp(u, c.u, q) for q in d])
        P['t']['d'] = S.track(S.inv(d, lo, hi), K)
if a.live:
    P['g'] = dict(rp=S.inv(c.VK['returnPhase'], *S.GL['rp'][:2]), length=S.inv(1.0, *S.GL['length'][:2]), bar=S.inv(0., *S.GL['bar'][:2]), floor=S.inv(0., *S.GL['floor'][:2]), eq=np.zeros(6, np.float32))
FIX = []
if a.plan:
    f_, i_ = a.plan.rsplit(':', 1); q = json.load(open(f_))[i_]; K = T // 2 + 2; tx = np.array(q['x'])[np.clip(np.arange(K) - 1, 0, len(q['x']) - 1)]
    for j, k in enumerate(list(S.ART) + ['velum']):
        b = {**S.ART, **S.COM}[k]; P['t'][k] = S.track(S.inv(tx[:, j], *b[:2]), K)
        if not a.free: FIX.append(k)
if a.targets:
    f_, i_ = a.targets.rsplit(':', 1); ph = next(r for r in json.load(open(f_)) if r['id'] == i_)['phones']; e = [0.]; t_ = 0.
    for p_ in ph:
        if p_['t0'] > t_ + .03: e.append(p_['t0'])
        e.append(p_['t1']); t_ = p_['t1']
    if e[-1] < dur / 16000 - .03: e.append(dur / 16000)
    K = T // 2 + 2; tk = np.arange(K) * .01
    def knots(n):
        m = np.concatenate([x0 + (np.arange(n) + .5) / n * (x1 - x0) for x0, x1 in zip(e[:-1], e[1:])]); NK = 60 * n; assert len(m) <= NK
        return np.append(m, m[-1] + .1 * np.arange(1, NK - len(m) + 1)).astype(np.float32)
    def put(t, v, m): return dict(ph=np.interp(m, t, v).astype(np.float32), sh=np.zeros(len(m), np.float32), m=m)
    art = list(S.ART) + ['velum', 'lat']; print('targets for each articulator:', len(e) - 1, 'x', a.per)
    for k in list(P['t']):
        n = a.per if k in art else a.srctargets
        if n: P['t'][k] = put(tk, np.asarray(S.up(jax.tree.map(jnp.asarray, P['t'][k]), K)), knots(n))
    if a.srctargets:
        for k in ('Rd', 'logA'): P['p'][k] = put(gci, P['p'][k], knots(a.srctargets))
P = jax.tree.map(jnp.asarray, P)
tgt = S.logmels(jnp.asarray(x, jnp.float32), floor=0.)
FL = 1e-10 * 0 + float(10 ** ((max(float(t.max()) for t in tgt) - 62) / 10))
tgt = S.logmels(jnp.asarray(x, jnp.float32), floor=FL)


def loss(P, key):
    y, X, G = S.synth(c, a.cond, P, g, T, key)
    ms = S.logmels(y, floor=FL)
    l = sum(jnp.mean(jnp.sqrt((u - v) ** 2 + 1)) for u, v in zip(ms, tgt)) / len(ms)
    p = S.pulse(P['p'], g)
    reg = S.smooth_cost(X, a.cond) + .05 * jnp.mean((p['Rd'][1:] - p['Rd'][:-1]) ** 2) + .02 * jnp.mean(p['dt'] ** 2) + .02 * jnp.mean((p['logA'][1:] - p['logA'][:-1]) ** 2)
    return l + reg, (l, reg)


sched = optax.join_schedules([optax.linear_schedule(.1 * a.lr, a.lr, 20), optax.cosine_decay_schedule(a.lr, max(1, a.iters - 20), .03)], [20])
opt = optax.chain(optax.clip_by_global_norm(5.), optax.adam(sched, b1=.9, b2=.98))
st = opt.init(P)


@jax.jit
def step(P, st, key):
    (_, (l, r)), gr = jax.value_and_grad(loss, has_aux=True)(P, key)
    if a.live:
        gr = {**gr, 'g': jax.tree.map(jnp.zeros_like, gr['g'])}
    if a.fixlen: gr = {**gr, 'g': {**gr['g'], 'length': jnp.zeros_like(gr['g']['length'])}}
    if FIX:
        gr = {**gr, 't': {k: jax.tree.map(jnp.zeros_like, v) if k in FIX else v for k, v in gr['t'].items()}}
    if a.srctargets: gr['p']['dt'] = jnp.zeros_like(gr['p']['dt'])
    ok = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True)
    gr = jax.tree.map(lambda v: jnp.where(ok, v, 0), gr)
    u, st = opt.update(gr, st)
    return optax.apply_updates(P, u), st, l, r, ok


key = jax.random.PRNGKey(a.seed)
t0 = time.time(); hist = []; bad = 0
for i in range(a.iters):
    key, k = jax.random.split(key)
    P, st, l, r, ok = step(P, st, k)
    bad += not bool(ok)
    if i == 0: t1, c1 = time.time(), time.process_time()
    if i % 50 == 0 or i == a.iters - 1:
        hist.append((i, round(float(l), 3), round(float(r), 3)))
        print(os.path.basename(a.out), i, 'loss %.3f reg %.3f' % (l, r), '%.2f s/it' % ((time.time() - t1) / max(1, i)), flush=True)
wall, cpu = time.time() - t1, time.process_time() - c1
y, X, G = jax.jit(lambda P, k: S.synth(c, a.cond, P, g, T, k))(P, jax.random.PRNGKey(99))
y = np.asarray(y)[:dur]
sf.write(a.out + '.wav', np.clip(y, -1, 1), 16000)
pickle.dump(dict(cond=a.cond, P=jax.tree.map(np.asarray, P), A=np.asarray(X['A']), X={k: np.asarray(v) for k, v in X.items() if k != 'A'}, G={k: float(v) for k, v in G.items()},
                 gci=gci, vo=vo, hist=hist, wall=wall, cpu=cpu, dur=dur / 16000, iters=a.iters, T=T, bad=bad), open(a.out + '.pkl', 'wb'))
print('done', a.out, hist[-1], 'bad steps', bad, 'wall %.0f s, CPU %.0f s for %.2f s of sound' % (wall, cpu, T * .005), {k: round(float(v), 3) for k, v in G.items()})
