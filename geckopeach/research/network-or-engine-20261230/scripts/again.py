"""The training copy sounds the controls of fit.py again, with another noise.   python3 again.py <person.pkl> <folder of the fits> <out folder> <arm,arm> <id,id> [seed ...]"""
import sys; A = sys.argv[1:]; H = __file__.rsplit('/', 1)[0]; sys.argv = ['fit.py', A[0], A[2], 'now', A[4]]
exec(open(H + '/fit.py').read().split("for i in a.ids.split(',')")[0])
def make(i, z, seed, b, n, NG, rich_):
    k = int(z['first']); g = jnp.asarray(np.concatenate([z['gci'][k:], np.asarray(b['g'])[NG:]]), jnp.float32); r = jnp.asarray(np.pad(z['raw'], ((0, T - n), (0, 0)), mode='edge'), jnp.float32); more = None; key = jax.random.PRNGKey(seed)
    if rich_: t = g * 100; j = jnp.clip(t.astype(int), 0, T - 2); f = jnp.clip(t - j, 0, 1); k1, key = jax.random.split(key); more = rich.added(TAB, g, r[j, 21] * (1 - f) + r[j + 1, 21] * f, jnp.asarray(np.pad(z['am'], ((0, 600 - NG), (0, 0))), jnp.float32), jnp.asarray(np.pad(z['br'], ((0, T - n), (0, 0)), mode='edge'), jnp.float32), rich.noises(k1, S_NZ, L), L)
    return np.asarray(engine3(c, r, g_, g, [key], False, b['rel'], more=more)[0][0])
if __name__ == '__main__':
    for i in A[4].split(','):
        b, n, NG, keep, d = prepare(i)
        for m in A[3].split(','):
            z = np.load(f'{A[1]}/{m}/{i}.npz')
            for s in A[5:] or ['1']: os.makedirs(f'{A[2]}/{s}/{m}', exist_ok=True); y = make(i, z, int(s), b, n, NG, 'am' in z.files); sf.write(f'{A[2]}/{s}/{m}/{i}.wav', np.clip(y[:int(d['dur'] * 16000)], -1, 1), 16000, subtype='FLOAT')
