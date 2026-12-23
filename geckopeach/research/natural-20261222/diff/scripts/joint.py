"""A small learned planner: ONE table of targets for all sentences. Trained on sentences, then used on sentences that it has not seen.
  python3 joint.py <js.json> <dir with ref.json and wav> <out dir> --test id,id [--ctx] [--visits n]
Shared by all sentences: for each phone and each articulator (10, velum, lateral port) one target and one time shift; the voice constants and the equaliser. --ctx adds a term of the phone
before and of the phone after (additive); --net adds a small network. Free for each sentence: the sources only (as in fit.py --plan). Test: the shared values are fixed; only the sources are fitted (750 steps)."""
import argparse, json, os, pickle, time
import numpy as np, soundfile as sf, jax, jax.numpy as jnp, optax, model as M, synth as S, epochs as E
ap = argparse.ArgumentParser(); ap.add_argument('js'); ap.add_argument('ref'); ap.add_argument('out'); ap.add_argument('--test'); ap.add_argument('--ctx', action='store_true'); ap.add_argument('--net', type=int, default=0, help='hidden size: a small network on the phone, two neighbours on each side and the three durations, added to the table')
ap.add_argument('--visits', type=int, default=200); ap.add_argument('--lr', type=float, default=.04); ap.add_argument('--wd', type=float, default=.003); ap.add_argument('--titers', type=int, default=750)
ap.add_argument('--netlr', type=float, default=0., help='learning rate of the network (default: that of the table)'); ap.add_argument('--ntrain', type=int, default=0, help='use only the first n training sentences'); ap.add_argument('--drop', type=float, default=0., help='dropout in the network while it trains'); ap.add_argument('--val', type=int, default=0, help='the last n sentences only watch: their sources are fitted, the shared values do not see them')
a = ap.parse_args(); os.makedirs(a.out, exist_ok=True); c = M.Const(a.js); T, N, NK = 680, 560, 60; K = T // 2 + 2; ART = list(S.ART) + ['velum', 'lat']; B = {**S.ART, **S.COM}; rng = np.random.default_rng(0)
R = json.load(open(a.ref + '/ref.json')); PH = ['<pad>', '_'] + sorted({p['p'] for r in R for p in r['phones']}); D = {}
for r in R:
    x, fs = sf.read(f'{a.ref}/{r["id"]}.wav'); assert fs == 16000; x = x / np.abs(x).max() * .5; dur = len(x)
    if dur > T * 80: continue
    gci, vo, _, _ = E.epochs(x); x = np.pad(x, (0, T * 80 - dur)); gci = np.append(gci, gci[-1] + .008 * np.arange(1, N - len(gci) + 1)); vo = np.pad(vo, (0, N - len(vo)))
    P = S.init(c, 'a', T, gci); q = np.array([np.sqrt(np.mean(x[max(0, int(t * 16000) - 80):int(t * 16000) + 80] ** 2) + 1e-9) if 0 <= t * 16000 < len(x) - 80 else 1e-4 for t in gci]); P['p']['logA'] = np.where(vo > 0, np.log(q) + .5, np.log(q) - 2.5).astype(np.float32)
    e = [0.]; l = []; t_ = 0.
    for p in r['phones']:
        if p['t0'] > t_ + .03: e.append(p['t0']); l.append('_')
        e.append(p['t1']); l.append(p['p']); t_ = p['t1']
    if e[-1] < dur / 16000 - .03: e.append(dur / 16000); l.append('_')
    m = (np.array(e[1:]) + np.array(e[:-1])) / 2; n = len(m); m = np.append(m, m[-1] + .1 * np.arange(1, NK - n + 1)).astype(np.float32); ids = np.array([PH.index(z) for z in l] + [0] * (NK - n))
    tg = S.logmels(jnp.asarray(x, jnp.float32), floor=0.); FL = float(10 ** ((max(float(t.max()) for t in tg) - 62) / 10))
    D[r['id']] = dict(gci=jnp.asarray(gci, jnp.float32), m=jnp.asarray(m), ids=jnp.asarray(ids), tgt=S.logmels(jnp.asarray(x, jnp.float32), floor=FL), FL=FL, dur=dur, loc=jax.tree.map(jnp.asarray, dict(t={k: v for k, v in P['t'].items() if k not in ART}, p=P['p'])))
G0 = {k: jnp.asarray(v) for k, v in P['g'].items()}; test = a.test.split(','); train = [i for i in D if i not in test]; val = train[-a.val:] if a.val else []; train = [i for i in train if i not in val][:a.ntrain or None]; seen = {int(j) for i in train for j in D[i]['ids']}
print(len(train), 'train', len(test), 'test sentences;', len(PH), 'phones; phones of the test that the training has not:', {PH[int(j)] for i in test for j in D[i]['ids']} - {PH[j] for j in seen}, flush=True)
z = lambda: jnp.zeros((len(PH), len(ART)), jnp.float32); SH = dict(g=G0, tab=z() + jnp.asarray([float(S.inv(B[k][2], *B[k][:2])) for k in ART]), sh=z(), L=z(), Rr=z())
if a.net:
    W = lambda i, o, g=1.: jnp.asarray(rng.normal(size=(i, o)) * g / i ** .5, jnp.float32)
    SH['net'] = dict(e=jnp.asarray(rng.normal(size=(len(PH), 16)) * .5, jnp.float32), a=W(83, a.net), ab=jnp.zeros(a.net), b=W(a.net, a.net), bb=jnp.zeros(a.net), o=W(a.net, 2 * len(ART), .05))
def netout(w, i, m, key=None):
    dr = (lambda x, n: x * jax.random.bernoulli(jax.random.fold_in(key, n), 1 - a.drop, x.shape) / (1 - a.drop)) if key is not None and a.drop else (lambda x, n: x)
    n = i.shape[0]; e = jnp.pad(w['e'][i], ((2, 2), (0, 0))); du = jnp.log(jnp.maximum(jnp.diff(m, prepend=m[0] - .1), .02) / .08); du = jnp.pad(du, (0, 2)); x = jnp.concatenate([e[k:n + k] for k in range(5)] + [du[k:n + k, None] for k in range(3)], 1)
    x = dr(x, 1); h = dr(jnp.tanh(x @ w['a'] + w['ab']), 2); h = dr(jnp.tanh(h @ w['b'] + w['bb']), 3); return h @ w['o'] * 3
def build(sh, loc, d, key=None):
    i = d['ids']; tg = sh['tab'][i]
    if a.ctx: pr = jnp.concatenate([jnp.ones(1, int), i[:-1]]); nx = jnp.concatenate([i[1:], jnp.zeros(1, int)]); tg = tg + sh['L'][pr] + sh['Rr'][nx]
    s2 = sh['sh'][i]
    if a.net: q = netout(sh['net'], i, d['m'], key); tg, s2 = tg + q[:, :len(ART)], s2 + q[:, len(ART):]
    return dict(g=sh['g'], p=loc['p'], t={**loc['t'], **{k: dict(ph=tg[:, j], sh=s2[:, j], m=d['m']) for j, k in enumerate(ART)}})
def loss(sh, loc, d, key, tr=False):
    y, X, _ = S.synth(c, 'a', build(sh, loc, d, jax.random.fold_in(key, 7) if tr else None), d['gci'], T, key); ms = S.logmels(y, floor=d['FL']); l = sum(jnp.mean(jnp.sqrt((u - v) ** 2 + 1)) for u, v in zip(ms, d['tgt'])) / len(ms); p = loc['p']
    return l + S.smooth_cost(X, 'a') + .05 * jnp.mean((p['Rd'][1:] - p['Rd'][:-1]) ** 2) + .02 * jnp.mean(p['dt'] ** 2) + .02 * jnp.mean((p['logA'][1:] - p['logA'][:-1]) ** 2) + a.wd * (jnp.sum(sh['L'] ** 2) + jnp.sum(sh['Rr'] ** 2)) / len(ART), l
def adam(n, lr): return optax.chain(optax.clip_by_global_norm(5.), optax.adam(optax.join_schedules([optax.linear_schedule(.1 * lr, lr, 20), optax.cosine_decay_schedule(lr, n - 20, .03)], [20]), b1=.9, b2=.98))
best = (9e9, None); oS, oL, oT = adam(a.visits * len(train), a.lr * .5), adam(a.visits, a.lr), adam(a.titers, a.lr); NR = a.netlr / (a.lr * .5) if a.netlr else 1.; fin = lambda g: jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), g, True)
arr = lambda d: {k: d[k] for k in ('gci', 'm', 'ids', 'tgt', 'FL')}
@jax.jit
def step(sh, loc, ss, sl, d, key):
    (_, l), (gs, gl) = jax.value_and_grad(loss, (0, 1), has_aux=True)(sh, loc, d, key, True); ok = fin((gs, gl)); gs, gl = jax.tree.map(lambda v: jnp.where(ok, v, 0), (gs, gl)); u, ss = oS.update(gs, ss); u = {k: jax.tree.map(lambda x: x * NR, v) if k == 'net' else v for k, v in u.items()}; w, sl = oL.update(gl, sl); return optax.apply_updates(sh, u), optax.apply_updates(loc, w), ss, sl, l
@jax.jit
def vstep(sh, loc, sl, d, key):
    (_, l), gl = jax.value_and_grad(loss, 1, has_aux=True)(sh, loc, d, key); ok = fin(gl); gl = jax.tree.map(lambda v: jnp.where(ok, v, 0), gl); w, sl = oL.update(gl, sl); return optax.apply_updates(loc, w), sl, l
@jax.jit
def tstep(sh, loc, sl, d, key):
    (_, l), gl = jax.value_and_grad(loss, 1, has_aux=True)(sh, loc, d, key); ok = fin(gl); gl = jax.tree.map(lambda v: jnp.where(ok, v, 0), gl); w, sl = oT.update(gl, sl); return optax.apply_updates(loc, w), sl, l
ren = jax.jit(lambda sh, loc, d, k: S.synth(c, 'a', build(sh, loc, d), d['gci'], T, k)[0]); key = jax.random.PRNGKey(0); ss = oS.init(SH); sl = {i: oL.init(D[i]['loc']) for i in train + val}; loc0 = {i: D[i]['loc'] for i in D}; t0 = time.time(); H = []
def out(i, sh, loc): sf.write(f'{a.out}/{i}.wav', np.clip(np.asarray(ren(sh, loc, arr(D[i]), jax.random.PRNGKey(99)))[:D[i]['dur']], -1, 1), 16000)
for v in range(a.visits):
    ls = []
    for i in rng.permutation(train):
        key, k = jax.random.split(key); SH, D[i]['loc'], ss, sl[i], l = step(SH, D[i]['loc'], ss, sl[i], arr(D[i]), k); ls.append(float(l))
    if val:
        lv = []
        for i in val: key, k = jax.random.split(key); D[i]['loc'], sl[i], l = vstep(SH, D[i]['loc'], sl[i], arr(D[i]), k); lv.append(float(l))
        m = float(np.mean(lv)); H.append((v, 'val', round(m, 3)))
        if v >= a.visits // 2 and m < best[0]: best = (m, jax.tree.map(np.asarray, SH), v)
        if v % 5 == 0: print('visit', v, 'held-out loss %.3f' % m, flush=True)
    if v % 10 == 0 or v == a.visits - 1: H.append((v, round(float(np.mean(ls)), 3))); print('visit', v, 'train loss %.3f' % np.mean(ls), '%.0f s' % (time.time() - t0), flush=True)
    if v % 50 == 49:
        pickle.dump(jax.tree.map(np.asarray, dict(SH=SH, loc={i: D[i]['loc'] for i in train}, visit=v, hist=H)), open(a.out + '/ck.pkl', 'wb'))
        for i in train[:6]: out(i, SH, D[i]['loc'])
tr = dict(zip(train, ls))
for i in train[:24]: out(i, SH, D[i]['loc'])
te = {}
if best[1] is not None: print('test with the shared values of visit', best[2], flush=True); SH = jax.tree.map(jnp.asarray, best[1])
for i in test:
    lo, st = loc0[i], oT.init(loc0[i])
    for n in range(a.titers): key, k = jax.random.split(key); lo, st, l = tstep(SH, lo, st, arr(D[i]), k)
    te[i] = round(float(l), 3); out(i, SH, lo); print('test', i, te[i], flush=True)
json.dump(dict(hist=H, test=te, train=train, phones=PH, art=ART, shared=jax.tree.map(lambda v: np.round(np.asarray(v, float), 4).tolist(), SH)), open(a.out + '/joint.json', 'w'))
