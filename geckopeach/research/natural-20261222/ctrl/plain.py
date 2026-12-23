"""Reference without our engine: the same network and features predict the WORLD spectrum of the recording (60 mel bands and 5 aperiodicity bands), with the recorded pitch and voicing.
It shows what these features and this quantity of speech can give with a free filter, and it is a fast test of features and of the regularisation (minutes).
  python3 plain.py <data.pkl> --ntrain n [--h 192 --drop .1 ...] [--render <folder>]    held-out number: mean |error| in dB of the 60 bands on V"""
import argparse, pickle, json, os, time
from net import *
import optax, pyworld as pw, soundfile as sf
from ctrl import split
ap = argparse.ArgumentParser(); ap.add_argument('data'); ap.add_argument('--ntrain', type=int, default=48); ap.add_argument('--steps', type=int, default=4000); ap.add_argument('--h', type=int, default=192); ap.add_argument('--lr', type=float, default=.002); ap.add_argument('--wd', type=float, default=.02); ap.add_argument('--drop', type=float, default=.1); ap.add_argument('--render'); ap.add_argument('--noplanner', action='store_true'); ap.add_argument('--zero', default='', help='feature columns set to zero'); ap.add_argument('--which', default='t20')
a = ap.parse_args(); D = pickle.load(open(a.data, 'rb')); U = json.load(open(os.path.dirname(a.data) + '/usable.json')); tr, va, te = split(D, U, a.ntrain); cf = os.path.dirname(a.data) + '/world.pkl'
k = np.arange(513) * 16000 / 1024; mel = lambda f: 2595 * np.log10(1 + f / 700); f = 700 * (10 ** (np.linspace(mel(30), mel(8000), 62) / 2595) - 1); W = np.maximum(0, np.minimum((k - f[:-2, None]) / (f[1:-1] - f[:-2])[:, None], (f[2:, None] - k) / (f[2:] - f[1:-1])[:, None]))
for i in range(60):
    if W[i].sum() < .3: W[i, np.argmin(np.abs(k - f[i + 1]))] = 1
W /= W.sum(1, keepdims=True); fc = f[1:-1]
if not os.path.exists(cf):
    Q = {}
    for i in [i for i in U if i in D]:
        x = D[i]['x'].astype(float); f0, t = pw.harvest(x, 16000, 60, 300, 10.); sp = pw.cheaptrick(x, f0, t, 16000, fft_size=1024); ap_ = pw.d4c(x, f0, t, 16000, fft_size=1024); Q[i] = (f0, (10 * np.log10(sp @ W.T + 1e-10)).astype(np.float32), pw.code_aperiodicity(ap_, 16000).astype(np.float32), ap_[:, ::32].astype(np.float32))
    pickle.dump(Q, open(cf, 'wb'))
Q = pickle.load(open(cf, 'rb')); ya = np.concatenate([Q[i][1] for i in tr]); ym, ys = ya.mean(0), ya.std(0); nap = Q[tr[0]][3].shape[1]; KK = 120; rng = np.random.default_rng(0)
Z = [int(v) for v in a.zero.split(',') if v]
for i in D: D[i]['flt'][:, Z] = 0
def crop(i, k0):
    d = D[i]; n = min(len(d['idx']), len(Q[i][1])); j = np.clip(np.arange(k0 - MG, k0 + KK + MG), 0, n - 1); jj = np.clip(np.arange(k0, k0 + KK), 0, n - 1); return d['idx'][j], d['flt'][j], d['pr'][j], (Q[i][1][jj] - ym) / ys, Q[i][3][jj], (np.arange(KK) + k0 < n - 2).astype(np.float32)
bat = lambda ids: [np.stack(v) for v in zip(*[crop(i, int(rng.integers(-3, max(-2, len(D[i]['idx']) - KK)))) for i in rng.choice(ids, 16)])]
vb = [np.stack(v) for v in zip(*[crop(i, k) for i in va for k in range(0, max(1, len(D[i]['idx']) - 40), KK)])]; w = init(rng, a.h, out=60 + nap, planner=not a.noplanner)
def loss(w, b, key=None): y = net(w, *b[:3], key, a.drop if key is not None else 0.)[:, MG:-MG]; e = jnp.abs(y[..., :60] - b[3]) * ys; m = b[5][..., None]; return (jnp.sum(jnp.sqrt((e) ** 2 + 1) * m) / 60 / m.sum() + 3 * jnp.sum((y[..., 60:] - b[4]) ** 2 * m) / m.sum() / nap), jnp.sum(e * m) / 60 / m.sum()
opt = optax.adamw(optax.cosine_decay_schedule(a.lr, a.steps, .02), b2=.98, weight_decay=a.wd, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t)); st = opt.init(w)
@jax.jit
def step(w, st, b, k): (_, e), g = jax.value_and_grad(loss, has_aux=True)(w, b, k); u, st = opt.update(g, st, w); return optax.apply_updates(w, u), st, e
vl = jax.jit(lambda w, b: loss(w, b)[1]); key = jax.random.PRNGKey(0); best = (99, None); t0 = time.time(); tl = []; H = []
for n in range(a.steps + 1):
    if n % 250 == 0:
        v = float(vl(w, vb)); H.append((n, round(v, 3), round(float(np.mean(tl or [0])), 3))); tl = []
        if v < best[0]: best = (v, jax.tree.map(np.asarray, w), n)
    key, k_ = jax.random.split(key); w, st, l = step(w, st, bat(tr), k_); tl.append(float(l))
print('n', a.ntrain, 'h', a.h, 'drop', a.drop, 'wd', a.wd, 'zero', a.zero, 'noplanner' if a.noplanner else '', 'best val %.3f dB at %d' % best[::2], 'train at the end', H[-1][2], '%.0f s' % (time.time() - t0), H[::4], flush=True)
if a.render:
    os.makedirs(a.render, exist_ok=True); w = jax.tree.map(jnp.asarray, best[1])
    for i in dict(t20=te, val=va)[a.which]:
        d = D[i]; f0, s, _, _ = Q[i]; n = min(len(f0), len(d['idx'])); y = np.asarray(net(w, d['idx'][None, :n], d['flt'][None, :n], d['pr'][None, :n]))[0]; sp = y[:, :60] * ys + ym; spk = np.stack([np.interp(k, fc, q) for q in sp]); apk = np.stack([np.interp(np.arange(513), np.arange(nap) * 32, q) for q in np.clip(y[:, 60:], .001, .999)]); f0 = f0[:n].copy()
        x = pw.synthesize(f0, 10 ** (spk / 10), np.where(f0[:, None] > 0, apk, 1.).copy(), 16000, 10.); sf.write(f'{a.render}/{i}.wav', np.clip(x / np.abs(x).max() * .5, -1, 1)[:int(d['dur'] * 16000)], 16000)
