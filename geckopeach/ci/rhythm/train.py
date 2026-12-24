"""Train the five small networks of src/prosody.js on the rows of prep.py, on all cores, for a fixed time.
  python3 train.py <rows folder> <state folder of the last leg> <new state folder> <out.json> --h 192 --seed 1 --minutes 100
Same features and same form as the page (pros/train.py fwd: tanh h, tanh h with a bypass, linear + a straight line from the input). The first leg starts from zero; a later leg goes on from its weights
with half of the learning rate, on all labels that are there then. The rate follows a cosine over the TIME, so a slow runner also ends well. Prints one JSON line at the end."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '4')
import argparse, glob, json, sys, time, numpy as np, jax, jax.numpy as jnp, optax
H = os.path.dirname(os.path.abspath(__file__)); G = H + '/../../'
from importlib.util import spec_from_file_location as sp, module_from_spec as mo
q = sp('ptrain', G + 'research/natural-20261222/pros/train.py'); PT = mo(q); q.loader.exec_module(PT)
a = argparse.ArgumentParser(); a.add_argument('rows'); a.add_argument('old'); a.add_argument('new'); a.add_argument('out'); a.add_argument('--h', type=int, default=96); a.add_argument('--seed', type=int, default=0); a.add_argument('--minutes', type=float, default=10); a.add_argument('--epochs', type=float, default=60); a.add_argument('--drop', type=float, default=.05); a.add_argument('--who', default='michael'); a.add_argument('--gru', action='store_true', help='networks that hear the whole sentence: tanh h, two layers of GRU in both directions (h / 2 each) with a bypass, linear + a straight line; src/prosody.js SeqNet'); a = a.parse_args()
SHARE = dict(dur=.46, f0=.34, level=.12, pause=.05, plen=.03); LR = .004; B = 2048
old = f'{a.old}/nets.npz'; O = np.load(old) if os.path.exists(old) else None; leg = int(O['leg']) + 1 if O is not None else 1; S = {} ; info = {}
def table(k):
    F = sorted(glob.glob(f'{a.rows}/*.{k}.npz')); Z = [np.load(f) for f in F]; n = np.cumsum([0] + [1 + int(z['s'].max(initial=-1)) for z in Z]); return np.concatenate([z['x'] for z in Z]), np.concatenate([z['y'] for z in Z]).astype(np.float32), np.concatenate([z['s'] + n[i] for i, z in enumerate(Z)])
def gru_init(rng, n, h, m):
    d = h // 2; r = lambda i, o: jnp.asarray(rng.normal(size=(i, o)) / i ** .5, jnp.float32); w = dict(a=r(n, h), ab=jnp.zeros(h), o=jnp.zeros((h, m)), l=jnp.zeros((n, m)), ob=jnp.zeros(m))
    for j in range(4): w[f'W{j}'] = r(h, 3 * d); w[f'U{j}'] = r(d, 3 * d); w[f'b{j}'] = jnp.concatenate([jnp.full(d, -1.), jnp.zeros(2 * d)])
    return w
def gru_fwd(w, x, on, key=None, p=0.):
    """x [sentences, places, inputs], on [sentences, places] 1 = a true place. Layers: 0 forward, 1 backward, on the sum: 2 forward, 3 backward"""
    k = jax.random.split(key, 3) if key is not None else [None] * 3; dr = lambda v, k, q: v if k is None else v * jax.random.bernoulli(k, 1 - q, v.shape) / (1 - q); m = jnp.swapaxes(on, 0, 1)[:, :, None]
    def layer(j, h, back):
        U = w[f'U{j}']; d = U.shape[0]; z = jnp.swapaxes(h @ w[f'W{j}'] + w[f'b{j}'], 0, 1)
        def f(s, q): v, m = q; u = jax.nn.sigmoid(v[:, :d] + s @ U[:, :d]); r = jax.nn.sigmoid(v[:, d:2 * d] + s @ U[:, d:2 * d]); c = jnp.tanh(v[:, 2 * d:] + (r * s) @ U[:, 2 * d:]); s = m * ((1 - u) * s + u * c) + (1 - m) * s; return s, s
        return jnp.swapaxes(jax.lax.scan(f, jnp.zeros((h.shape[0], d)), (z, m), reverse=back)[1], 0, 1)
    x = dr(x, k[0], p / 3); h = jnp.tanh(x @ w['a'] + w['ab'])
    for j in (0, 2): h = h + jnp.concatenate([layer(j, dr(h, k[1 + j // 2], p), False), layer(j + 1, dr(h, k[1 + j // 2], p), True)], -1)
    return h @ w['o'] + x @ w['l'] + w['ob']
def fit(k, X, Y, W, s, h, kind, minutes, wd=.01):
    rng = np.random.default_rng([a.seed, leg]); div = 240. if X.dtype == np.uint8 else 1.; n = len(X); seq = a.gru and k != 'plen'; b = min(B, n); w = (gru_init if seq else PT.init)(rng, X.shape[1], h, Y.shape[1])
    if O is not None and f'{k}.a' in O and all(f'{k}.{v}' in O and O[f'{k}.{v}'].shape == x.shape for v, x in w.items()): w = {v: jnp.asarray(O[f'{k}.{v}']) for v in w}; lr0 = LR / 2
    else: w['ob'] = jnp.asarray((Y * W).sum(0) / W.sum(0) if kind == 'mse' else np.zeros(Y.shape[1]), jnp.float32); lr0 = LR
    if seq: lr0 /= 2
    o = optax.chain(optax.clip_by_global_norm(2. if not seq else 1.), optax.scale_by_adam(), optax.add_decayed_weights(wd, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t))); st = o.init(w)
    def loss(w, x, y, m, key): f = gru_fwd(w, x, (m[..., 0] > 0) * 1., key, a.drop) if seq else PT.fwd(w, x, key, a.drop); return (jnp.sum(optax.losses.huber_loss(f, y, delta=1.) * m) if kind == 'mse' else jnp.sum(optax.sigmoid_binary_cross_entropy(f, y) * m)) / m.sum()
    @jax.jit
    def step(w, st, x, y, m, key, lr): g = jax.grad(loss)(w, x.astype(jnp.float32) / div, y, m, key); u, st = o.update(g, st, w); return jax.tree.map(lambda p, v: p - lr * v, w, u), st
    if seq: # whole sentences, those of about the same length together; the place after the last row is empty (weight 0)
        first = np.flatnonzero(np.r_[True, s[1:] != s[:-1]]); size = np.diff(np.r_[first, n]); T = np.array([12, 20, 28, 36, 48, 64, 96, 160]); bucket = np.searchsorted(T, size); X = np.concatenate([X, X[:1] * 0]); Y = np.concatenate([Y, Y[:1] * 0]); W = np.concatenate([W, W[:1] * 0])
        def epoch():
            L = []
            for j, t in enumerate(T):
                q = rng.permutation(np.flatnonzero(bucket == j)); c = max(4, B // t)
                L += [(t, q[i:i + c]) for i in range(0, len(q) - c + 1, c)]
            return [L[i] for i in rng.permutation(len(L))]
        def pick(z): t, q = z; i = first[q][:, None] + np.arange(t); return np.where(np.arange(t) < size[q][:, None], i, n)
    else:
        def epoch(): ix = rng.permutation(n); return [ix[i:i + b] for i in range(0, n - b + 1, b)]
        pick = np.sort
    key = jax.random.PRNGKey(a.seed * 1000 + leg); t0 = time.time(); j = 0; E = 0; done = 0.; L = []; at = 0
    while done < 1:
        if at == len(L): L = epoch(); at = 0; E += 1
        if not L: print(k, 'too few sentences'); break
        i = pick(L[at]); at += 1; key, q = jax.random.split(key); w, st = step(w, st, X[i], Y[i], W[i], q, lr0 * (.02 + .98 * .5 * (1 + np.cos(np.pi * done)))); j += 1
        if j % 20 == 0: jax.block_until_ready(w['ob']); done = max((time.time() - t0) / 60 / minutes, (E - 1 + at / len(L)) / a.epochs)
    info[k] = dict(rows=n, epochs=round(E - 1 + at / max(1, len(L)), 2), minutes=round((time.time() - t0) / 60, 1)); print(k, info[k], flush=True); return jax.tree.map(np.asarray, w)
nets = {}
for k, part in SHARE.items():
    X, Y, sent = table(k); h = a.h if k in ('dur', 'f0') else a.h // 2 if k == 'level' else 32
    if k == 'f0': Y, W = Y[:, :4], Y[:, 4:] + 1e-3; mean = float((Y * W).sum() / W.sum()); Z = X[:20000].astype(np.float32)
    else: W = np.ones_like(Y)
    if k == 'dur': ZD = X[:20000].astype(np.float32) / 240; mean_len = float(Y[:20000].mean())
    w = fit(k, X, Y, W, sent, h, 'bce' if k == 'pause' else 'mse', max(.2, a.minutes * part)); nets[k] = w; S.update({f'{k}.{v}': x for v, x in w.items()}); del X, Y, W
os.makedirs(a.new, exist_ok=True); np.savez(a.new + '/nets.npz.part.npz', leg=leg, **S); os.replace(a.new + '/nets.npz.part.npz', a.new + '/nets.npz')
# Register and speed: the means of pitch and ln length are moved to those of the man of the page, so that rate 1.3 and pitch 0.8 of the homepage mean the same with this file.
N = {k: PT.pack([w]) for k, w in nets.items()}; M = json.load(open(G + 'data/prosody-man.json')); g = M['choice'].get('gain', 1); m_pitch = float(PT.run(M['f0'], Z).mean()); m_len = float(PT.run(M['dur'], ZD).mean()) - mean_len
for w in N['f0']: w['ob'] = [float('%.5g' % (v + m_pitch - mean)) for v in w['ob']]
for w in N['dur']: w['ob'] = [float('%.5g' % (v + m_len)) for v in w['ob']]
for w in N['plen']: w['ob'] = [float('%.5g' % (v + .5 * m_len)) for v in w['ob']]  # the unit of dur is 0.5 ln, of plen 1 ln
one = dict(len=[1], s=[1e-9] * 5, r=PT.b64(np.zeros(5)), g=PT.b64(np.zeros(2)))
out = dict(about='Rhythm (lengths, pauses, pitch, level) learned from the inside values of Kokoro-82M (Apache-2.0), voice ' + dict(michael='am_michael', heart='af_heart', bella='af_bella', emma='bf_emma')[a.who] + ', on sentences of Common Voice (CC0 1.0). Made by geckopeach/ci/rhythm; read by src/prosody.js. TRIAL.', **{k: N[k] for k in ('dur', 'f0', 'pause', 'plen', 'level')}, plenSd=0, bank=one, irr=M['irr'], choice=dict(pause=0., noise=0., jump=0., step=0., spread=[0, 0, 0], gain=1., dips=1), dips=M['dips'], melody={**M['melody'], 'kinds': {}}, register=dict(pitch_moved=round(3 * (m_pitch - mean), 2), length_factor=round(float(np.exp(.5 * m_len)), 4)))
json.dump(out, open(a.out, 'w'), separators=(',', ':')); print(json.dumps(dict(leg=leg, tables=info, bytes=os.path.getsize(a.out))))
