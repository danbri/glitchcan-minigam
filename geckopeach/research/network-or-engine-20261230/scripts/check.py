"""The independent check (../README.md, section 16) with the program of fit.py. TRACT_SO: the compiled tract.c.
  python3 check.py smooth <person.pkl> <folder of the fits> <out> <arm,arm> <id,id> <noise,noise>     all controls once more through the smoothing of the network, amounts through a mean of 5 pulses -> <out>/<noise>/<arm>/<id>.wav
  python3 check.py sharp <person.pkl> <folder of the fits> <out> now <id,id> <noise,noise>     the smoothing turned back in part, k = 0, 0.5, 1 -> <out>/<noise>/<k>/<id>.wav
  python3 check.py recover <person.pkl> <folder of the fits> <out> <none|size of a slow random error> <id,id> <steps>          the target is our own sound: can the search of arm (a) find controls that exist? <out>/<target|start|found>/<id>.wav"""
import sys; J, *A = sys.argv[1:]; H = __file__.rsplit('/', 1)[0]
exec(open(H + '/again.py').read().split("if __name__ == '__main__'")[0].replace('A = sys.argv[1:]', 'A = [A[0], A[1], A[2], "a", A[4]]' if J == 'recover' else 'A = A').replace("'now', A[4]]", "'a' if J == 'recover' else 'now', A[4], '--lr', '.04', '--steps', A_[5] if J == 'recover' else '1']").replace('import sys;', 'import sys; A_ = sys.argv[2:];'))
def again(raw): return np.asarray(means(jnp.asarray(np.pad(raw, ((0, T - len(raw)), (0, 0)), mode='edge'), jnp.float32)))[:len(raw)]
def write(p, y, d): os.makedirs(os.path.dirname(p), exist_ok=True); sf.write(p, np.clip(np.asarray(y)[:int(d['dur'] * 16000)], -1, 1), 16000, subtype='FLOAT')
for i in A_[4].split(','):
    b, n, NG, keep, d = prepare(i)
    if J == 'sharp':
        z = dict(np.load(f'{A_[1]}/now/{i}.npz')); raw = z['raw']
        for k in (0., .5, 1.):
            z['raw'] = raw + k * (raw - again(raw))
            for s in A_[5].split(','): write(f'{A_[2]}/{s}/{k:g}/{i}.wav', make(i, z, int(s), b, n, NG, False), d)
        print(i, flush=True); continue
    if J == 'smooth':
        for m in A_[3].split(','):
            z = dict(np.load(f'{A_[1]}/{m}/{i}.npz')); z['raw'] = again(z['raw'])
            if 'am' in z: z['am'] = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 2, 'edge'), np.ones(5) / 5, 'valid'), 0, z['am'])
            for s in A_[5].split(','): write(f'{A_[2]}/{s}/{m}/{i}.wav', make(i, z, int(s), b, n, NG, 'am' in z), d)
        print(i, flush=True); continue
    z = np.load(f'{A_[1]}/now/{i}.npz'); good = jnp.asarray(np.pad(z['raw'], ((0, T - n), (0, 0)), mode='edge'), jnp.float32); true = np.asarray(engine3(c, good, g_, b['g'], [jax.random.PRNGKey(7)], False, b['rel'])[0][0]); write(f'{A_[2]}/target/{i}.wav', true, d); write(f'{A_[2]}/again/{i}.wav', engine3(c, good, g_, b['g'], [jax.random.PRNGKey(99)], False, b['rel'])[0][0], d)
    if A_[3] == 'none': j = np.minimum(np.arange(T), n - 1); fl = d['flt'].copy(); fl[:, 12] += SHIFT - MID; r0 = start(d['idx'][j][None], fl[j][None], d['pr'][j][None], jnp.zeros((1, T, 40), jnp.float32))
    else: rng = np.random.default_rng(int(i[1:])); e = sum(rng.standard_normal((T // 8 + 2, 29))[np.minimum((np.arange(T) + k) // 8, T // 8)] for k in range(8)) / 8; r0 = means(good + jnp.asarray(e * np.asarray(good[:n]).std(0) * float(A_[3]), jnp.float32))
    x = jnp.asarray(true, jnp.float32); fl_ = melfloor(x, 1); b |= dict(r0=r0, x=x, fl=fl_, mx=lms(x, fl_), FX=HB.feats(HB.P, (x * b['w'])[None]), Fx=two(x, b['g']), ix=irregular(x, b['g'], b['pm']))
    P = dict(t={str(s): jnp.zeros((T // s + 2, 29)) for s in LV}, dt=jnp.zeros(600), lag=jnp.float32(0.)); y0 = one(P, b, jax.random.PRNGKey(99))[2]; write(f'{A_[2]}/start/{i}.wav', y0, d); full = lambda P: np.asarray(look(P, b, jax.random.PRNGKey(98), HB.P)).round(3).tolist()
    ls = np.arange(-8, 25) / 1e4; P['lag'] = jnp.float32(ls[int(np.argmin([float(lagof(y0, b, l)) for l in ls]))]); size = lambda r: float(np.abs(np.asarray(r - good)[:n] / np.asarray(good[:n]).std(0).clip(.05)).mean()); perfect = np.asarray(look(dict(P, t=P['t']), dict(b, r0=good), jax.random.PRNGKey(98), HB.P)).round(3).tolist(); print(i, 'losses (spectrum, hubert, size, phase, noise): start', full(P), 'true controls', perfect, 'error of the controls %.3f' % size(r0), flush=True)
    st = opt.init(P); key = jax.random.PRNGKey(0); t0 = time.time()
    for k in range(a.steps if a.steps > 1 else 0):
        key, u = jax.random.split(key); P, st, v, f = step(P, st, b, u, HB.P, k % 2 == 0)
        if (k + 1) % 100 == 0: print(i, k + 1, full(P), '%.0f s' % (time.time() - t0), flush=True)
    r, g, y, X = one(P, b, jax.random.PRNGKey(99)); write(f'{A_[2]}/found/{i}.wav', y, d); print(i, 'end', full(P), 'error of the controls %.3f' % size(r), flush=True); np.savez(f'{A_[2]}/{i}.npz', raw=np.asarray(r)[:n], start=np.asarray(r0)[:n], good=np.asarray(good)[:n])
