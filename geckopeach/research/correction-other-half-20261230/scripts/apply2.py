"""As apply.py of the first correction, with the sharp closing in the pulses.   python3 apply2.py <root> <true|text|own> <net.pkl> <out folder> <noises> [ids] [--cor=folder] [--loud=2] [--much=1] [--swap] [--p=dB --n=dB: pulses and noise over 1 kHz louder or softer] [--chance=1: size of the chance numbers]   parts of the correction by themselves: [--ph=1: phases] [--low=1: sizes under 1 kHz] [--high=1: sizes over 1 kHz] [--nm=1: noise] [--smooth=0: mean over so many pulses to each side]"""
import sys; from model import *; import apply as A0, pickle, soundfile as sf; from cor import add; from split import CP, CN
A = [x for x in sys.argv[1:] if x[:2] != '--']; O = {x[2:].split('=')[0]: x.split('=')[1] if '=' in x else '1' for x in sys.argv if x[:2] == '--'}; root, kind, net, out, noises = A[:5]; ids = A[5].split(',') if len(A) > 5 else sorted(f.split('/')[-1][:-5] for f in glob.glob(f'{root}/{kind}/*.json'))
Z = pickle.load(open(net, 'rb')); P = jax.tree.map(jnp.asarray, Z['P']); much, dp, dn = float(O.get('much', 1)), float(O.get('p', 0)), float(O.get('n', 0)); get = lambda i: add(load(root, i, kind), O.get('cor', ''), float(O.get('loud', 2))); up = lambda c, d: jnp.asarray(np.clip((c - 900) / 300, 0, 1) * d / 8.686, jnp.float32)
@jax.jit
def play(P, b, z):
    h = trunk(P, b['F']); e = jnp.concatenate([at(h, b['g'] / HOP + CTX), b['Q'], z], -1); S = run(P['p2'], act(run(P['p1'], e))); H = run(P['n2'], act(run(P['n1'], e))).reshape(*e.shape[:2], 4, NB); on = jnp.clip(2 * b['Q'][..., 5:6] - .5, 0, 1); fl = lambda k: float(O.get(k, 1)); hi = up(CP, 8.686); S = S * jnp.concatenate([fl('low') * (1 - hi) + fl('high') * hi, jnp.full(PH, fl('ph'))]); H = fl('nm') * H; q_ = int(O.get('smooth', 0)); av = lambda X: sum(jnp.roll(X, j, 1) for j in range(-q_, q_ + 1)) / (2 * q_ + 1); S, H = av(S), av(H); S = (much * S).at[..., :BANDS].add(on * up(CP, dp)); H = much * H + on[..., None] * up(CN, dn); y, n = pulsed(S, H, b['g'], b['T'], b['m'], b['v'], b['n1']); return y + n
for k, i in enumerate(ids):
    d = get(i); n = len(d['x'][0])
    if 'swap' in O: e = get(ids[(k + 1) % len(ids)]); d['F'] = e['F'][np.arange(len(d['F'])) % len(e['F'])]; d['Q'] = e['Q'][np.arange(len(d['Q'])) % len(e['Q'])]
    for s in map(int, noises.split(',')):
        b = A0.stack(P, Z, d, s); c = Z['chance']; key = jax.random.PRNGKey(1000 * s); e = jax.random.normal(key, (1, b['g'].shape[1], c)); h = c - c // 2
        if c: q = jax.lax.scan(lambda q, v: ((r := .9 * q + .436 * v), r), e[:, 0, h:], jnp.moveaxis(e[:, :, h:], 1, 0))[1]; e = jnp.concatenate([e[:, :, :h], jnp.moveaxis(q, 0, 1)], -1)
        y = np.asarray(play(P, b, float(O.get('chance', 1)) * e))[0]; assert np.isfinite(y).all(); os.makedirs(f'{out}/{s}', exist_ok=True); sf.write(f'{out}/{s}/{i}.wav', y[:n], FS, subtype='FLOAT')
print(out, len(ids), 'sentences')
