"""Arm (d): the controls of several sentences and ONE set of constants of the voice, fitted together. Losses, weights and rates of fit.py of ../../network-or-engine-20261230. Limits: ../constants.md.
  python3 fit2.py joint  <person.pkl> <out folder> <arm> <id,id,...> <steps> [model,...]            all sentences vote on the constants in each step -> <out>/<arm>/constants.npz, <id>.npz
  python3 fit2.py hold   <person.pkl> <out folder> <arm> <id,id,...> <steps> <constants.npz | today> [model,...]    only the controls and closings move
  python3 fit2.py render <person.pkl> <folder with <id>.npz> <out folder> <id,id,...> <constants.npz | today> [model,...]    noises 99, 1, 2, 3 (for the scores) and 7 (for map.py) -> <out>/<noise>/<id>.wav
  python3 fit2.py lowest <person.pkl> <folder of now> <out.json> <id,id,...>                        the losses of our own sound against itself with another noise
model: names of model2.py (arm e). TRACT_SO, TRACT2_SO: the compiled tract.c and tract2.c."""
import sys; JOB, *A = sys.argv[1:]; HERE = __file__.rsplit('/', 1)[0]; STEPS = A[4] if JOB in ('joint', 'hold') else '1'
sys.argv = ['fit.py', A[0], '/tmp/claude-0/s/771556418488/scratchpad/constants/unused', 'a', A[3], '--steps', STEPS, '--lr', '.04']
__file__ = HERE + '/../../network-or-engine-20261230/scripts/fit.py'
exec(open(HERE + '/../../network-or-engine-20261230/scripts/fit.py').read().split('rate = dict(')[0])
sys.path.insert(0, HERE); import freevoice as V
MODEL = A[{'joint': 5, 'hold': 6, 'render': 5}.get(JOB, 9):]; MODEL = MODEL[0].split(',') if MODEL else []
E = None
if MODEL: import model2; E = model2.make(MODEL, V, c)
SOUND = lambda K, r, g, key, rel: V.sound2(c, r, g_, K, g, key, rel, None if E is None else {**E, 'K': K})
def sound(P, K, b, key):
    r = b['r0'] + means(up(P['t'])); g = b['g'] + a.move * jnp.tanh(P['dt']) * b['vo']; y, X = SOUND(K, r, g, key, b['rel']); return r, g, y, X
def loss(P, Q, b, key, HP, hub):
    K = V.inside({k: K0[k] + V.STEP[k] * v for k, v in Q.items()}); r, g, y, X = sound(P, K, b, key); l = specloss_(b['mx'], lms(y, b['fl']), mk, b['ok'], T).mean(); h = HB.dist(HB.feats(HP, (y * b['w'])[None]), b['FX'], b['ok'][None]).mean() if hub else 0.; gl = b['g'] + P['lag']; si, ph = harmonics(y, b['Fx'], (gl, b['g']), b['on']); d = irregular(y, gl, b['pm']) - b['ix']; w = b['pm'][:, None] / (b['pm'].sum() + 1); no = jnp.sum((jnp.sqrt(d * d + 1) - 1) * w) / 7
    return l + 2 * a.hub * h + smoothcost(X, 1, T, a.smc) + .01 * rawcost(r) + a.size * si + a.phase * ph + a.noise * no + RIDGE * sum(jnp.sum(v ** 2) for v in Q.values()), jnp.stack([l, h, si, ph, no])
RIDGE = 2e-5
rate = dict(t=a.lr, dt=.03, lag=2e-6); opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({k: optax.adam(sched(v), b2=.98) for k, v in rate.items()}, lambda P: {k: jax.tree.map(lambda _: k, v) for k, v in P.items()})); optK = optax.chain(optax.clip_by_global_norm(5.), optax.adam(sched(.05), b2=.98))
@partial(jax.jit, static_argnums=(6, 7))
def step(P, st, Q, b, key, HP, hub, free):
    f = jax.value_and_grad(loss, argnums=(0, 1) if free else 0, has_aux=True); (_, v), gr = f(P, Q, b, key, HP, hub); fin = jax.tree.reduce(lambda u, z: u & jnp.all(jnp.isfinite(z)), gr, True); gr = jax.tree.map(lambda z: jnp.where(fin, z, 0), gr); gP, gQ = gr if free else (gr, None); u, st = opt.update(gP, st, P); return optax.apply_updates(P, u), st, gQ, v, fin
@jax.jit
def stepK(Q, st, gs):
    g = jax.tree.map(lambda *z: sum(z) / len(z), *gs); u, st = optK.update(g, st, Q); Q = optax.apply_updates(Q, u); K = V.inside({k: K0[k] + V.STEP[k] * v for k, v in Q.items()}); return {k: (K[k] - K0[k]) / V.STEP[k] for k in Q}, st
one = jax.jit(sound); look = jax.jit(lambda P, Q, b, key, HP: loss(P, Q, b, key, HP, True)[1]); lagof = jax.jit(lambda y, b, l: harmonics(y, b['Fx'], (b['g'] + l, b['g']), b['on'])[1])
def begin(i):
    b, n, NG, keep, d = prepare(i); P = dict(t={str(s): jnp.zeros((T // s + 2, 29)) for s in LV}, dt=jnp.zeros(600), lag=jnp.float32(0.)); y0 = one(P, K0, b, jax.random.PRNGKey(99))[2]; ls = np.arange(-8, 25) / 1e4; P['lag'] = jnp.float32(ls[int(np.argmin([float(lagof(y0, b, l)) for l in ls]))]); return dict(b=b, n=n, NG=NG, keep=keep, d=d, P=P, st=opt.init(P), log=[])
def save(i, s, K, path):
    r, g, y, X = one(s['P'], K, s['b'], jax.random.PRNGKey(99)); assert np.isfinite(np.asarray(y)).all(); gg = np.sort(np.asarray(g, float)[:s['NG']]); np.savez(f'{path}/{i}.npz', raw=np.asarray(r)[:s['n']], gci=np.concatenate([s['d']['gci'][~s['keep']], gg]), first=int((~s['keep']).sum()), log=np.array(s['log']), speed=np.array(speeds(X, s['n'])), lag=float(s['P']['lag'])); return speeds(X, s['n'])
def fromfile(p): z = np.load(p); return {k: jnp.asarray(z[k]) for k in z.files}
def play(i, z, K, b, n, NG, seed):
    k = int(z['first']); g = jnp.asarray(np.concatenate([z['gci'][k:], np.asarray(b['g'])[NG:]]), jnp.float32); r = jnp.asarray(np.pad(z['raw'], ((0, T - n), (0, 0)), mode='edge'), jnp.float32); return PLAY(K, r, g, jax.random.PRNGKey(seed), b['rel'])
PLAY = jax.jit(lambda *q: SOUND(*q)[0]); NAMES = 'spec %.3f hub %.4f size %.3f phase %.3f noise %.3f'; K0 = {**V.today(c), **({} if E is None else E['start'])}
if E is not None: V.STEP.update(E['step']); V.LIMITS.update(E['limits'])
if __name__ == '__main__' and JOB in ('joint', 'hold'):
    path = f'{A[1]}/{A[2]}'; os.makedirs(path, exist_ok=True); ids = A[3].split(','); free = JOB == 'joint'; Q = {k: jnp.zeros_like(v) for k, v in K0.items()}
    if not free and A[5] != 'today': K = fromfile(A[5]); Q = {k: (K.get(k, K0[k]) - K0[k]) / V.STEP[k] for k in K0}
    real = lambda Q: V.inside({k: K0[k] + V.STEP[k] * v for k, v in Q.items()}); print(sum(v.size for v in K0.values()), 'constants', 'free' if free else 'held', flush=True)
    for group in [ids] if free else [[i] for i in ids]:
        if all(os.path.exists(f'{path}/{i}.npz') for i in group) and not free: continue
        W = {i: begin(i) for i in group}; stK = optK.init(Q); key = jax.random.PRNGKey(0); t0 = time.time(); bad = 0
        full = lambda k: [W[i]['log'].append([k, *np.asarray(look(W[i]['P'], Q, W[i]['b'], jax.random.PRNGKey(98), HB.P)).tolist()]) for i in group] and print(k, *[i + ' ' + NAMES % tuple(W[i]['log'][-1][1:]) for i in group], '%.0f s' % (time.time() - t0), 'bad', bad, sep='\n  ' if len(group) > 1 else ' ', flush=True); full(0)
        for k in range(a.steps):
            gs = []
            for i in group: s = W[i]; key, z = jax.random.split(key); s['P'], s['st'], gQ, v, f = step(s['P'], s['st'], Q, s['b'], z, HB.P, k % 2 == 0, free); gs.append(gQ); bad += not bool(f)
            if free: Q, stK = stepK(Q, stK, gs)
            if (k + 1) % 100 == 0 or k + 1 == a.steps: full(k + 1); free and np.savez(f'{path}/constants.npz', **{q: np.asarray(v) for q, v in real(Q).items()}); [save(i, W[i], real(Q), path) for i in group]
        for i in group: print(i, 'speed %.3f, over the limit %.1f %%' % save(i, W[i], real(Q), path), flush=True)
if __name__ == '__main__' and JOB == 'render':
    K = K0 if A[4] == 'today' else {**K0, **fromfile(A[4])}
    for i in A[3].split(','):
        b, n, NG, keep, d = prepare(i); z = np.load(f'{A[1]}/{i}.npz')
        for s in (99, 1, 2, 3, 7): os.makedirs(f'{A[2]}/{s}', exist_ok=True); y = np.asarray(play(i, z, K, b, n, NG, s)); assert np.isfinite(y).all(); sf.write(f'{A[2]}/{s}/{i}.wav', np.clip(y[:int(d['dur'] * 16000)], -1, 1), 16000, subtype='FLOAT')
        print('ready', i, flush=True)
if __name__ == '__main__' and JOB == 'lowest':
    O = {}
    for i in A[3].split(','):
        b, n, NG, keep, d = prepare(i); x = play(i, np.load(f'{A[1]}/{i}.npz'), K0, b, n, NG, 7); fl_ = melfloor(x, 1); b |= dict(x=x, fl=fl_, mx=lms(x, fl_), FX=HB.feats(HB.P, (x * b['w'])[None]), Fx=two(x, b['g']), ix=irregular(x, b['g'], b['pm'])); P = dict(t={str(s): jnp.zeros((T // s + 2, 29)) for s in LV}, dt=jnp.zeros(600), lag=jnp.float32(0.)); O[i] = np.asarray(look(P, {k: jnp.zeros_like(v) for k, v in K0.items()}, b, jax.random.PRNGKey(98), HB.P)).round(4).tolist(); print(i, NAMES % tuple(O[i]), flush=True)
    json.dump(O, open(A[2], 'w'))
