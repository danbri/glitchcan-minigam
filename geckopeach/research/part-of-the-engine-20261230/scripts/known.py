"""Can the common search of fit2.py find constants that are known? (../check.md, test C.) The target is our own engine with constants drawn by lot and the fitted controls of arm d.
  python3 known.py target <person.pkl> <controls-d.npz> <out folder> <id,id,...> <seed>    -> person.pkl (x = the target), constants.npz (the true ones), lowest.json (losses of the true constants and controls, other noise), target/<id>.wav, true/<noise>/<id>.wav
  python3 known.py compare <true constants.npz> <found constants.npz> <person.pkl>                   error of each constant, start (today) and found, over its step
Then fit2.py joint and hold with this person.pkl."""
import sys; J, *B = sys.argv[1:]; H2 = __file__.rsplit('/', 1)[0]; sys.argv = ['fit2.py', 'none', B[0] if J == 'target' else '-', '-', '-', B[3] if J == 'target' else 'f1']
if J == 'target':
    __file__ = H2 + '/fit2.py'; exec(open(__file__).read().split("if __name__ == '__main__'")[0]); rng = np.random.default_rng(int(B[4])); Z_ = np.load(B[1]); O_ = B[2]; os.makedirs(O_ + '/target', exist_ok=True); K = {}; SIZE = dict(w0=.2, wb=.16, ws=.09, h0=.04, hb=.04, ea=.15, beat=.15, mic=.15, phase=.15, el=.25)
    for k, (s, t, lo, hi, _) in V.LIMITS.items():
        lo, hi, m = np.broadcast_to(lo, s) * 1., np.broadcast_to(hi, s) * 1., np.asarray(K0[k]); curve = s and k not in ('hollow', 'hollowhz', 'width')
        K[k] = np.clip(m + SIZE.get(k, .1) * rng.standard_normal(s), lo, hi) if curve else lo + (hi - lo) * rng.uniform(.2, .8, s)
    K = {k: jnp.asarray(v, jnp.float32) for k, v in K.items()}; np.savez(O_ + '/constants.npz', **{k: np.asarray(v) for k, v in K.items()}); N = {}; low = {}
    for i in B[3].split(','):
        b, n, NG, keep, d = prepare(i); z = {k: Z_[f'd/{i}/{k}'] for k in ('raw', 'gci', 'first')}; m = int(d['dur'] * 16000); y = np.asarray(play(i, z, K, b, n, NG, 7)); assert np.isfinite(y).all(); x = np.zeros(len(d['x']), np.float32); k = min(len(x), len(y)); x[:k] = -y[:k]; N[i] = dict(d, x=x, gci=np.asarray(z['gci'], d['gci'].dtype)); sf.write(f'{O_}/target/{i}.wav', y[:m], 16000, subtype='FLOAT')
        for s in (99, 1, 2, 3): os.makedirs(f'{O_}/true/{s}', exist_ok=True); sf.write(f'{O_}/true/{s}/{i}.wav', np.asarray(play(i, z, K, b, n, NG, s))[:m], 16000, subtype='FLOAT')
        D[i] = N[i]; b, n, NG, keep, d = prepare(i); b['r0'] = jnp.asarray(np.pad(z['raw'], ((0, T - n), (0, 0)), mode='edge'), jnp.float32); P = dict(t={str(s): jnp.zeros((T // s + 2, 29)) for s in LV}, dt=jnp.zeros(600), lag=jnp.float32(0.)); low[i] = np.asarray(look(P, {k: (K[k] - K0[k]) / V.STEP[k] for k in K0}, b, jax.random.PRNGKey(98), HB.P)).round(4).tolist(); print(i, 'level', np.sqrt((y ** 2).mean()), np.abs(y).max(), NAMES % tuple(low[i]), flush=True)
    pickle.dump(dict(D=N, shift=SHIFT), open(O_ + '/person.pkl', 'wb'), protocol=4); json.dump(low, open(O_ + '/lowest.json', 'w'))
else:
    __file__ = H2 + '/fit2.py'; sys.argv[2] = B[2]; exec(open(__file__).read().split("if __name__ == '__main__'")[0]); a, b = np.load(B[0]), np.load(B[1]); t = {k: np.asarray(v) for k, v in K0.items()}; print('constant: true, today, found (single numbers) or mean error (curves); error of found / error of today')
    for k in a.files: r = lambda v: float(np.sqrt(((a[k] - v) ** 2).mean())); print('%-9s' % k, *(['%.4g' % float(v) for v in (a[k], t[k], b[k])] if a[k].shape == () else ['error today %.3g, found %.3g' % (r(t[k]), r(b[k]))]), '%.2f' % (r(b[k]) / max(r(t[k]), 1e-9)))
