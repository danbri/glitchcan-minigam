"""Can the free filter of freedom.py be known from the controls, and what does the known part bring? (../check.md, test H.) Ridge, each sentence left out once.
  python3 knowfilter.py <person.pkl> <constants.npz> <out folder> <id,...> <folder of filter> [folder of the same fits with another SEED]
Features: 29 controls and the speech sound now, 30 and 70 ms before and after. Writes <out>/<known | true | late>/<noise>/<id>.wav: the fitted controls with the known filter, with the fitted one, with the fitted one 400 ms late (control), and nofilter (controls of the same fit, no filter)."""
import sys; P0_, CON, OUT_, IDS, FOLD, *MORE = sys.argv[1:]; H2 = __file__.rsplit('/', 1)[0]; sys.argv = ['fit2.py', 'none', P0_, '-', '-', IDS]; __file__ = H2 + '/fit2.py'
exec(open(__file__).read().split("if __name__ == '__main__'")[0]); KD = {**K0, **fromfile(CON)}; ids = IDS.split(','); Z_ = {i: np.load(f'{FOLD}/{i}.npz') for i in ids}
half = lambda z, T_: (lambda t: (lambda i, f: z[i] * (1 - f) + z[i + 1] * f)(t.astype(int), (t - t.astype(int))[:, None]))(jnp.minimum(jnp.arange(T_) / 2, z.shape[0] - 1.001))
def feats(i):
    r = Z_[i]['raw']; n = len(r); q = np.tanh(r / 3); w = np.asarray(D[i]['idx']); w = w if w.ndim > 1 else w[:, None]; one_ = np.eye(64)[np.clip(w[:n, 2 if w.shape[1] > 2 else 0].astype(int), 0, 63)]; g = lambda v, s: v[np.clip(np.arange(n) + s, 0, n - 1)]; return np.concatenate([g(q, s) for s in (-7, -3, 0, 3, 7)] + [g(one_, s) for s in (-3, 0, 3)], 1), n
X = {}; Y = {}; ON = {}
for i in ids: X[i], n = feats(i); Y[i] = Z_[i]['f'][:n]; ON[i] = Z_[i]['raw'][:, 21] > -3
def power(p, on=True): return sum((((Y[i] - p[i]) ** 2).sum(1) * (ON[i] if on else 1)).sum() for i in ids) / sum(((Y[i] ** 2).sum(1) * (ON[i] if on else 1)).sum() for i in ids)
best = None
for l in (100, 1000, 10000):
    p = {}
    for i in ids:
        A, B = np.concatenate([X[j] for j in ids if j != i]), np.concatenate([Y[j] for j in ids if j != i]); m, s = A.mean(0), A.std(0) + 1e-3; A = (A - m) / s; mu = B.mean(0); p[i] = (X[i] - m) / s @ np.linalg.solve(A.T @ A + l * np.eye(A.shape[1]), A.T @ (B - mu)) + mu
    e = 1 - power(p); print('ridge %d: part of the power of the filter that is known, voiced %.3f, all %.3f' % (l, e, 1 - power(p, False)))
    if best is None or e > best[0]: best = e, p
p = {i: np.mean([Y[i][np.clip(np.arange(len(Y[i])) + k, 0, len(Y[i]) - 1)] for k in range(-3, 4)], 0) for i in ids}; print('the mean of the filter over 70 ms holds %.3f' % (1 - power(p)))
if MORE:
    for i in ids:
        if os.path.exists(f'{MORE[0]}/{i}.npz'): a, b = Y[i], np.load(f'{MORE[0]}/{i}.npz')['f'][:len(Y[i])]; o = ON[i]; print(i, 'two searches with other noises: likeness of the filters %.3f; one explains %.3f of the power of the other' % ((a[o] * b[o]).sum() / np.sqrt((a[o] ** 2).sum() * (b[o] ** 2).sum()), 1 - ((a[o] - b[o]) ** 2).sum() / (a[o] ** 2).sum()))
F_ = jax.jit(lambda r, g, key, rel, f: V.sound2(c, r, g_, KD, g, key, rel, {'filter': lambda T_: jnp.exp(jnp.clip(half(f, T_) @ MQ(24), -3, 3))})[0])
for i in ids:
    b, n, NG, keep, d = prepare(i); g = jnp.asarray(np.concatenate([Z_[i]['gci'], np.asarray(b['g'])[NG:]]), jnp.float32); r = jnp.asarray(np.pad(Z_[i]['raw'], ((0, T - n), (0, 0)), mode='edge'), jnp.float32); pad = lambda v: jnp.asarray(np.pad(v, ((0, T - len(v)), (0, 0))), jnp.float32)
    for w, f in dict(true=Y[i], known=best[1][i], late=np.roll(Y[i], 40, 0), nofilter=0 * Y[i]).items():
        for s in (99, 1, 2, 3): os.makedirs(f'{OUT_}/{w}/{s}', exist_ok=True); y = np.asarray(F_(r, g, jax.random.PRNGKey(s), b['rel'], pad(f))); assert np.isfinite(y).all(); sf.write(f'{OUT_}/{w}/{s}/{i}.wav', np.clip(y[:int(d['dur'] * 16000)], -1, 1), 16000, subtype='FLOAT')
