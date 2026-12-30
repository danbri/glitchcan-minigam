"""The most that a form can give: the numbers of the form move for one sentence, no network.   python3 fit.py <root of make.mjs + pack.py> <out folder> <fit|fitfine|fitproper|corner|cornerproper|split: the distance of split.py> <ids> [--steps 400] [--lr .05] [--cor folder of corner.mjs: the voice part gets the sharp closing, times --loud]
Writes <out>/<arm>/<noise>/<id>.wav (all noises of the file; in each step the fit hears another mixture of them, so it cannot learn one noise by heart) and <out>/<arm>/<id>.npz (the numbers)."""
import argparse, time; from model import *; from split import distance2, shares; import model, soundfile as sf, optax
ap = argparse.ArgumentParser(); [ap.add_argument(k) for k in ('root', 'out', 'arm', 'ids')]; ap.add_argument('--steps', type=int, default=400); ap.add_argument('--lr', type=float, default=.05); ap.add_argument('--cor', default=''); ap.add_argument('--loud', type=float, default=1.); ap.add_argument('--p1', type=float, default=.9); ap.add_argument('--p2', type=float, default=.75); ap.add_argument('--name', default=''); a = ap.parse_args()
FORMS = dict(fit=(32, 16, 24, 4), fitproper=(32, 16, 24, 4), fitfine=(80, 40, 40, 8), corner=(32, 16, 24, 4), cornerproper=(32, 16, 24, 4), split=(32, 16, 24, 4)); B_, F_, N_, K_ = FORMS[a.arm]; PROPER = a.arm.endswith('proper')
S1, S2, S3 = spread(B_, 513), spread(F_, 513), spread(N_, 257)
def form(A, H, g, T, m, voice, noises, apart=False):
    """as pulsed() of model.py, for any number of bands and places; several noises get the same numbers"""
    N = voice.shape[1]; B, P = g.shape; Tb = jnp.concatenate([T[:, :1], T[:, :-1]], 1); s, o = pieces(voice, g, Tb, T, HALFW, 1024); S = jnp.fft.rfft(s, axis=-1) * jnp.exp(soft(A[..., :B_]) @ S1 + 1j * (3 * A[..., B_:]) @ S2); y = add(jnp.fft.irfft(S, axis=-1) * m[..., None], o, N)
    q = (g[..., None] + T[..., None] * jnp.arange(K_) / K_).reshape(B, K_ * P); d = jnp.repeat(T / K_, K_, 1); db = jnp.concatenate([d[:, :1], d[:, :-1]], 1); G = jnp.exp(soft(H.reshape(B, K_ * P, N_)) @ S3); out = []
    for n in noises: s, o = pieces(n, q, db, d, 80, 512); out.append(y * (not apart) + add(jnp.fft.irfft(jnp.fft.rfft(s, axis=-1) * G, axis=-1) * jnp.repeat(m, K_, 1)[..., None], o, N))
    return (y, out[0]) if apart else out
def loss(U, b, k):
    if a.arm == 'split':
        c = jax.random.normal(k, (len(b['n']),)); y, z = form(*U, b['g'], b['T'], b['m'], b['v'], (jnp.tensordot(c / jnp.linalg.norm(c), b['n'], 1),), True); d = distance2(spectra(y + z), spectra(b['t'])); return d + .5 * shares(y, z, b['t'], b, a.p1, a.p2), d
    X = spectra(b['t']); E = jnp.linalg.qr(jax.random.normal(k, (len(b['n']), 2)))[0]; y1, y2 = form(*U, b['g'], b['T'], b['m'], b['v'], (jnp.tensordot(E[:, 0], b['n'], 1), jnp.tensordot(E[:, 1], b['n'], 1))); a1, a2 = spectra(y1), spectra(y2); d = .5 * (distance(a1, X) + distance(a2, X)); return d - .5 * distance(a1, a2) * PROPER, d
opt = optax.adam(1.)
@jax.jit
def step(U, s, b, r, k): (_, d), g = jax.value_and_grad(loss, has_aux=True)(U, b, k); u, s = opt.update(g, s, U); return optax.apply_updates(U, jax.tree.map(lambda x: r * x, u)), s, d
play = jax.jit(lambda U, b, n: form(*U, b['g'], b['T'], b['m'], b['v'], (n,))[0])
for i in a.ids.split(','):
    t0 = time.time(); d = load(a.root, i, 'true'); n = len(d['x'][0]); vo = d['x'][0] + (a.loud * np.pad(np.fromfile(f'{a.cor}/true/{i}.cor', np.int16)[LATE:], (0, LATE)) if a.cor else 0.); N = -(-n // 8000) * 8000; g = d['g'] * FS; per = np.diff(g, append=g[-1] + 140); NPP = -(-len(g) // 100) * 100
    pad = lambda v, r: jnp.asarray(np.concatenate([v, np.full((NPP - len(v), *v.shape[1:]), r)]).astype(np.float32)[None]); cut = lambda x: jnp.asarray(np.pad(x, (0, N))[:N].astype(np.float32)[None] / 8192)
    b = dict(g=pad(g, 1e6), T=pad(per, 140.), m=pad(np.ones(len(g)), 0.), Q=pad(d['Q'], 0.), v=cut(vo), n=jnp.stack([cut(x) for x in d['x'][1:]]), t=cut(d['t'])); U = (jnp.zeros((1, NPP, B_ + F_)), jnp.zeros((1, NPP, K_, N_))); s = opt.init(U); L = []
    for k in range(a.steps): U, s, e = step(U, s, b, a.lr * np.cos(np.pi / 2 * k / a.steps) ** 2 + .002, jax.random.PRNGKey(k)); L.append(float(e))
    for z in range(1, len(d['x'])): os.makedirs(f'{a.out}/{a.name or a.arm}/{z}', exist_ok=True); sf.write(f'{a.out}/{a.name or a.arm}/{z}/{i}.wav', np.asarray(play(U, b, cut(d['x'][z])))[0][:n], FS, subtype='FLOAT')
    np.savez_compressed(f'{a.out}/{a.name or a.arm}/{i}.npz', A=np.asarray(U[0][0, :len(g)], np.float16), H=np.asarray(U[1][0, :len(g)], np.float16)); print(a.arm, i, 'distance %.3f -> %.3f (step %d: %.3f), %.0f s' % (L[0], L[-1], a.steps // 2, L[a.steps // 2], time.time() - t0), flush=True)
