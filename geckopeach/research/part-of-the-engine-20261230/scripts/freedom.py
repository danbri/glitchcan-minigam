"""Which freedom does the engine lack? From the fitted controls of arm (d) the fit goes on with ONE more thing free for each sentence. These are upper limits, not models: ../constants.md, section 10.
  python3 freedom.py <person.pkl> <folder of <id>.npz of arm d> <constants.npz> <out folder> <none|tube|pulse|filter|slow|branch|fast,...> <id,id,...> <steps>
none: nothing more. tube: 12 widths from the folds to the lips, each at most 0.6 cm, as fast as the controls of the mouth. pulse: 16 amounts for each pulse (arm b of the older record).
filter: 24 numbers of a filter for each 10 ms, at most 26 dB. slow: the same filter, but through the mean over 70 ms of the mouth. branch: parts of the throat that stand still in the engine move, as slowly as the mouth: area and length of the pockets beside the voice box,
the hollow spaces beside the nose, the gap between the folds with the windpipe under it, the echo at the folds, the length of the tube. fast: the 29 controls without the means over 70 and 30 ms. Joined with +: more than one.
Writes <out>/<what>/<id>.npz (losses) and <out>/<what>/<noise>/<id>.wav (noises 99, 1, 2, 3, 7). SEED in the environment: the noises of the search (1)."""
import sys; P_, FROM, CONST, OUT_, WHAT, IDS, N_ = sys.argv[1:]; sys.argv = ['fit2.py', 'hold', P_, '-', '-', IDS, N_, CONST]; __file__ = __file__.rsplit('/', 1)[0] + '/fit2.py'
exec(open(__file__).read().split("if __name__ == '__main__'")[0]); import rich
KD = {**K0, **fromfile(CONST)}; TAB_ = jnp.asarray(rich.curves(100.8)); PL_ = jnp.asarray(np.stack([np.interp(c.u, np.linspace(.02, .98, 12), np.eye(12)[j]) for j in range(12)]), jnp.float32); half = lambda z, T_: (lambda t: (lambda i, f: z[i] * (1 - f) + z[i + 1] * f)(t.astype(int), (t - t.astype(int))[:, None]))(jnp.minimum(jnp.arange(T_) / 2, z.shape[0] - 1.001))
def begin2(i, what):
    b, n, NG, keep, d = prepare(i); z = np.load(f'{FROM}/{i}.npz'); k = int(z['first']); b['r0'] = jnp.asarray(np.pad(z['raw'], ((0, T - n), (0, 0)), mode='edge'), jnp.float32); g = z['gci'][k:]; move = np.clip((g - np.asarray(b['g'])[:NG]) / a.move, -.98, .98)
    P = dict(t={str(s): jnp.zeros((T // s + 2, 29)) for s in LV}, dt=jnp.asarray(np.pad(np.arctanh(move), (0, 600 - NG)), jnp.float32), lag=jnp.float32(z['lag']))
    if 'tube' in what: P['w'] = {str(s): jnp.zeros((T // s + 2, 12)) for s in LV}
    if 'pulse' in what: P['am'] = jnp.zeros((600, 16))
    if 'filter' in what: P['f'] = jnp.zeros((T, 24))
    if 'slow' in what: P['s'] = {str(s): jnp.zeros((T // s + 2, 24)) for s in LV}
    if 'branch' in what: P['b'] = {str(s): jnp.zeros((T // s + 2, 8)) for s in LV}
    if 'fast' in what: P['q'] = jnp.zeros((T, 29))
    return b, n, NG, keep, d, P
def sound3(P, b, key):
    r = b['r0'] + means(up(P['t'])) + (P['q'] if 'q' in P else 0.); g = b['g'] + a.move * jnp.tanh(P['dt']) * b['vo']; e = {}
    if 'w' in P: e['widths'] = lambda T_: half(.6 * jnp.tanh(smooth(up(P['w'])[None], 7)[0]), T_) @ PL_
    if 'am' in P: e['pulse'] = lambda E, X, raw, gci, q, ph, amp: (lambda s: jnp.sum((s[q] * (1 - ph)[:, None] + s[q + 1] * ph[:, None]).T * V.look1(TAB_, ph * 1024, 1024), 0))(jnp.exp(jnp.clip(X['_logA'], -12, 3))[:, None] * P['am'])
    if 's' in P: e['filter'] = lambda T_: jnp.exp(jnp.clip(half(smooth(up(P['s'])[None], 7)[0], T_) @ MQ(24), -3, 3))
    if 'b' in P:
        z = smooth(up(P['b'])[None], 7)[0]; near = lambda v, lo, hi, s, start: lo + (hi - lo) * jax.nn.sigmoid(jnp.log((start - lo) / (hi - start)) + v)[:, None]
        def branches(T_): v = half(z, T_); return dict(side=near(v[:, 0], .2, 1.6, 1, KD['side']), sidelen=near(v[:, 1], .69, 1.37, 1, KD['sidelen']), echo=near(v[:, 2], .6, .98, 1, KD['echo']), length=near(v[:, 3], .94, 1.06, 1, jnp.clip(KD['length'], .95, 1.05)), hollow=jnp.concatenate([near(v[:, 4], 0, .8, 1, jnp.maximum(KD['hollow'][0], .02)), near(v[:, 5], 0, .8, 1, jnp.maximum(KD['hollow'][1], .02))], 1))
        def leak(E, raw, T_): v = half(z, T_); ag = near(v[:, 6] - 5.3, 0, .2, 1, .1); al = .006 + 1j * 2 * np.pi * V.KHZ * 1000 / 35000; g2 = -.6 * jnp.exp(-2 * al[None] * near(v[:, 7], 12., 21., 1, 17.)); Zt = (1 + g2) / (1 - g2) / 2.5; return 1 / (.13 / ag + 1j * al.imag[None] * .36 / ag + Zt)
        e['branches'], e['leak'] = branches, leak
    if 'f' in P: e['filter'] = lambda T_: jnp.exp(jnp.clip(half(P['f'], T_) @ MQ(24), -3, 3))
    y, X = V.sound2(c, r, g_, KD, g, key, b['rel'], e); return r, g, y, X
def loss3(P, b, key, HP, hub):
    r, g, y, X = sound3(P, b, key); l = specloss_(b['mx'], lms(y, b['fl']), mk, b['ok'], T).mean(); h = HB.dist(HB.feats(HP, (y * b['w'])[None]), b['FX'], b['ok'][None]).mean() if hub else 0.; gl = b['g'] + P['lag']; si, ph = harmonics(y, b['Fx'], (gl, b['g']), b['on']); d = irregular(y, gl, b['pm']) - b['ix']; w = b['pm'][:, None] / (b['pm'].sum() + 1); no = jnp.sum((jnp.sqrt(d * d + 1) - 1) * w) / 7
    o = l + 2 * a.hub * h + smoothcost(X, 1, T, a.smc) + .01 * rawcost(r) + a.size * si + a.phase * ph + a.noise * no; o += a.ridge * jnp.mean(P['am'] ** 2) + a.jump * jnp.mean(jnp.diff(P['am'], axis=0) ** 2) if 'am' in P else 0.; o += .02 * jnp.mean(P['f'] ** 2) if 'f' in P else 0.; o += .02 * jnp.mean(up(P['s']) ** 2) if 's' in P else 0.; return o, jnp.stack([l, h, si, ph, no])
rate3 = dict(t=.02, dt=.015, lag=2e-6, w=.03, am=.03, f=.02, q=.03, s=.03, b=.05); optx = lambda P: optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({k: optax.adam(sched(rate3[k]), b2=.98) for k in P}, lambda P: {k: jax.tree.map(lambda _: k, v) for k, v in P.items()}))
for what in WHAT.split(','):
    os.makedirs(f'{OUT_}/{what}', exist_ok=True); f1 = jax.jit(sound3); lk = jax.jit(lambda P, b, k, HP: loss3(P, b, k, HP, True)[1]); O_ = None
    for i in IDS.split(','):
        if os.path.exists(f'{OUT_}/{what}/{i}.npz'): continue
        b, n, NG, keep, d, P = begin2(i, what)
        if O_ is None:
            O_ = optx(P)
            @partial(jax.jit, static_argnums=5)
            def go(P, st, b, key, HP, hub): (_, v), gr = jax.value_and_grad(loss3, has_aux=True)(P, b, key, HP, hub); fin = jax.tree.reduce(lambda u, z: u & jnp.all(jnp.isfinite(z)), gr, True); gr = jax.tree.map(lambda z: jnp.where(fin, z, 0), gr); u, st = O_.update(gr, st, P); return optax.apply_updates(P, u), st, v
        st = O_.init(P); key = jax.random.PRNGKey(int(os.environ.get('SEED', 1))); log = [np.asarray(lk(P, b, jax.random.PRNGKey(98), HB.P)).tolist()]; t0 = time.time()
        for k in range(a.steps):
            key, z = jax.random.split(key); P, st, v = go(P, st, b, z, HB.P, k % 2 == 0)
            if (k + 1) % 50 == 0: log.append(np.asarray(lk(P, b, jax.random.PRNGKey(98), HB.P)).tolist())
        for s in (99, 1, 2, 3, 7): os.makedirs(f'{OUT_}/{what}/{s}', exist_ok=True); r, g, y, X = f1(P, b, jax.random.PRNGKey(s)); y = np.asarray(y); assert np.isfinite(y).all(); sf.write(f'{OUT_}/{what}/{s}/{i}.wav', np.clip(y[:int(d['dur'] * 16000)], -1, 1), 16000, subtype='FLOAT')
        np.savez(f'{OUT_}/{what}/{i}.npz', log=np.array(log), raw=np.asarray(r)[:n], gci=np.asarray(g, float)[:NG], speed=np.array(speeds(X, n)), **{k: np.asarray(P[k]) for k in ('am', 'f') if k in P}, **{k: np.asarray(smooth(up(P[k])[None], 7)[0]) for k in ('s', 'b') if k in P}, **({'w': np.asarray(.6 * jnp.tanh(smooth(up(P['w'])[None], 7)[0]))} if 'w' in P else {})); print(what, i, 'start', NAMES % tuple(log[0]), '| end', NAMES % tuple(log[-1]), '%.0f s' % (time.time() - t0), flush=True)
