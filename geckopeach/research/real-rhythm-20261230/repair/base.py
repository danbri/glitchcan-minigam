"""Tables of rows.mjs, readers moved to one middle pitch and one width, the style of a sentence, and small networks that read a sentence in both directions (jax). Used by train.py."""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads=2')
import json, time, numpy as np, jax, jax.numpy as jnp, optax
G = os.path.dirname(os.path.abspath(__file__)) + '/../../../'; UNIT = 3. # semitones, as in the networks of the page
class Table:
    def __init__(s, *prefix, scale=True):
        s.scale = scale; X, P, L, s.S = [], [], [], []
        for p in prefix:
            M = json.load(open(p + '.json')); n = len(s.S); f = lambda k: np.fromfile(f'{p}.{k}', np.float32).reshape(-1, sum(M['n'][k]))
            for k, T in (('pitch', X), ('pause', P), ('plen', L)): a = f(k); a[:, -1] += n; T.append(a)
            s.S += M['sentences']
        a, p, l = map(np.concatenate, (X, P, L)); s.x, s.y, s.o, s.strong, s.i = a[:, :-10], a[:, -10:-6].copy(), a[:, -6:-2].copy(), a[:, -2], a[:, -1].astype(int); s.px, s.py, s.pi = p[:, :-2], p[:, -2], p[:, -1].astype(int); s.lx, s.ly, s.li = l[:, :-2], l[:, -2], l[:, -1].astype(int)
        s.reader = np.array([q['reader'] for q in s.S]); s.first = np.r_[np.flatnonzero(np.r_[True, np.diff(s.i) > 0]), len(s.i)]; s.style()
    def style(s):
        """Pitch: semitones round the middle of each reader, all with the width of the middle reader of the same sex. Style of a sentence: height, ln width round its line, end less start of the line, last syllable less the line; speed (ln)."""
        r = s.reader[s.i]; s.o *= np.isfinite(s.y); s.y = np.nan_to_num(s.y); s.who = {}
        for n in np.unique(r):
            k = r == n; w = s.o[k] > 0; v = s.y[k][w]
            if w.sum() < 60: s.o[k] = 0; continue
            m = np.median(v); v = v[np.abs(v - m) < 11] - m; s.who[n] = [m, np.std(v)]
        s.sex = {n: 'M' if m < 12 * np.log2(1.55) else 'F' for n, (m, _) in s.who.items()}; s.width = {g: np.median([w for n, (_, w) in s.who.items() if s.sex[n] == g] or [np.nan]) for g in 'MF'}
        for n, (m, w) in s.who.items(): k = r == n; s.y[k] = (s.y[k] - m) * (s.width[s.sex[n]] / w if s.scale else 1)
        s.o[np.abs(s.y) > 12] = 0; s.y = np.clip(s.y, -12, 12); s.y[s.o == 0] = 0; F = s.first; Z = np.full((len(s.S), 4), np.nan); s.mean = np.where(s.o.sum(1) > 0, (s.y * s.o).sum(1) / np.maximum(1, s.o.sum(1)), np.nan)
        for j, (a, b) in enumerate(zip(F[:-1], F[1:])):
            m = s.mean[a:b]; k = np.isfinite(m); n = b - a
            if k.sum() < 4: continue
            t = np.linspace(-.5, .5, n); c = np.polyfit(t[k], m[k], 1) if n > 4 else [0, m[k].mean()]; e = m - np.polyval(c, t); Z[j] = m[k].mean(), np.log(max(.4, e[k].std())), c[0], e[-1] if k[-1] else np.nan
        # speed: mean over the sounds of the rest of the length, less the usual rest of this sound (the borders of PocketSphinx are not those of the network)
        R = {}; [R.setdefault(p, []).append(v) for q in s.S for p, v in zip(q['phones'].split(), q['rest'])]; R = {p: np.median(v) for p, v in R.items()}; sp = np.array([np.mean([v - R[p] for p, v in zip(q['phones'].split(), q['rest'])]) for q in s.S])
        for n in s.who: k = s.reader == n; sp[k] -= np.median(sp[k])
        s.z = np.c_[Z, sp]; s.g = np.array([s.sex.get(r, '-') for r in s.reader]); s.u = np.array([q['inputs'] for q in s.S], np.float32)
def matrix(b, m): return np.frombuffer(b, np.int8, m['rows'] * m['cols'], m['from']).reshape(m['rows'], m['cols']) * np.array(m['scale'])[:, None]
def stored(json_, bin_, name):
    """a network of the page as weights for gru()"""
    n = json.load(open(json_))['timing'][name]; b = open(bin_, 'rb').read(); f = lambda m: jnp.asarray(matrix(b, m).T, jnp.float32); v = lambda x: jnp.asarray(x, jnp.float32); w = dict(a=f(n['first']), ab=v(n['first']['bias']), o=f(n['last']), ob=v(n['last']['bias']), l=f(n['direct']))
    for j, q in enumerate(q for p in n['layers'] for q in p): w[f'W{j}'] = f(q['input']); w[f'b{j}'] = v(q['input']['bias']); w[f'U{j}'] = jnp.concatenate([f(q['gates']), f(q['state'])], 1)
    return w
def fresh(rng, n, h, m):
    d = h // 2; r = lambda i, o: jnp.asarray(rng.normal(size=(i, o)) / i ** .5, jnp.float32); w = dict(a=r(n, h), ab=jnp.zeros(h), o=jnp.zeros((h, m)), l=jnp.zeros((n, m)), ob=jnp.zeros(m))
    for j in range(4): w[f'W{j}'] = r(h, 3 * d); w[f'U{j}'] = r(d, 3 * d); w[f'b{j}'] = jnp.concatenate([jnp.full(d, -1.), jnp.zeros(2 * d)])
    return w
def gru(w, x, on, key=None, p=0.):
    k = jax.random.split(key, 3) if key is not None else [None] * 3; dr = lambda v, k, q: v if k is None else v * jax.random.bernoulli(k, 1 - q, v.shape) / (1 - q); m = jnp.swapaxes(on, 0, 1)[:, :, None]
    def layer(j, h, back):
        U = w[f'U{j}']; d = U.shape[0]; z = jnp.swapaxes(h @ w[f'W{j}'] + w[f'b{j}'], 0, 1)
        def f(s, q): v, m = q; u = jax.nn.sigmoid(v[:, :d] + s @ U[:, :d]); r = jax.nn.sigmoid(v[:, d:2 * d] + s @ U[:, d:2 * d]); c = jnp.tanh(v[:, 2 * d:] + (r * s) @ U[:, 2 * d:]); s = m * ((1 - u) * s + u * c) + (1 - m) * s; return s, s
        return jnp.swapaxes(jax.lax.scan(f, jnp.zeros((h.shape[0], d)), (z, m), reverse=back)[1], 0, 1)
    x = dr(x, k[0], p / 3); h = jnp.tanh(x @ w['a'] + w['ab'])
    for j in (0, 2): h = h + jnp.concatenate([layer(j, dr(h, k[1 + j // 2], p), False), layer(j + 1, dr(h, k[1 + j // 2], p), True)], -1)
    return h @ w['o'] + x @ w['l'] + w['ob']
def wider(w, n):
    """n more inputs that do nothing yet"""
    return dict(w, a=jnp.concatenate([w['a'], jnp.zeros((n, w['a'].shape[1]))]), l=jnp.concatenate([w['l'], jnp.zeros((n, w['l'].shape[1]))]))
SIZES = np.array([6, 10, 16, 24, 36, 60, 120])
def batches(sent, rng, B, many):
    """sent: (first row, rows) of each sentence; index tables, -1 = empty"""
    n = sent[:, 1]; q = np.searchsorted(SIZES, n); L = []
    for j, t in enumerate(SIZES):
        k = rng.permutation(np.flatnonzero(q == j)); c = max(8, B // t)
        for a in range(0, len(k), c): i = np.resize(k[a:a + c], c) if many else k[a:a + c]; e = sent[i, 0][:, None] + np.arange(t); L.append(np.where(np.arange(t) < n[i][:, None], e, -1))
    return [L[i] for i in rng.permutation(len(L))]
def rows_of(idx): s = np.r_[np.flatnonzero(np.r_[True, np.diff(idx) != 0]), len(idx)]; return np.c_[s[:-1], np.diff(s)]
def fit(w, X, Y, W, idx, kind='mse', minutes=3., lr=1e-3, drop=.1, wd=.02, B=1536, seed=0, test=None, say=''):
    """test: (X, Y, W, idx) of other readers; the weights with the best test loss count"""
    rng = np.random.default_rng(seed); key = jax.random.PRNGKey(seed); one = lambda a: jnp.asarray(np.concatenate([a, a[:1] * 0]), jnp.float32); X, Y, W = map(one, (X, Y, W)); sent = rows_of(idx)
    if test: tx, ty, tw = map(one, test[:3]); tb = batches(rows_of(test[3]), np.random.default_rng(1), 4096, True)
    o = optax.chain(optax.clip_by_global_norm(1.), optax.scale_by_adam(), optax.add_decayed_weights(wd, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t))); st = o.init(w)
    def loss(w, x, y, m, on, key): f = gru(w, x, on, key, drop if key is not None else 0.); e = optax.losses.huber_loss(f, y, delta=1.) if kind == 'mse' else optax.sigmoid_binary_cross_entropy(f, y); return (e * m).sum(), m.sum()
    @jax.jit
    def step(w, st, x, y, m, on, key, lr): g = jax.grad(lambda w: (lambda a, b: a / jnp.maximum(b, 1))(*loss(w, x, y, m, on, key)))(w); u, st = o.update(g, st, w); return jax.tree.map(lambda p, v: p - lr * v, w, u), st
    val = jax.jit(lambda w, x, y, m, on: loss(w, x, y, m, on, None)); score = lambda w: (lambda v: v[0] / v[1])(np.sum([jax.device_get(val(w, tx[i], ty[i], tw[i], (i >= 0) * 1.)) for i in tb], 0)); t0 = time.time(); done = 0.; E = 0; best = (score(w), w, 0) if test else None; print(say, 'start', best and round(float(best[0]), 4), flush=True)
    while done < 1:
        E += 1; e = dict(w) if E == 1 else ema
        ema = e
        for i in batches(sent, rng, B, True):
            key, q = jax.random.split(key); done = (time.time() - t0) / 60 / minutes; w, st = step(w, st, X[i], Y[i], W[i], (i >= 0) * 1., q, lr * (.03 + .97 * .5 * (1 + np.cos(np.pi * min(1, done))))); ema = jax.tree.map(lambda a, b: .98 * a + .02 * b, ema, w)
            if done >= 1: break
        if test:
            v = score(ema); best = (v, ema, E) if v < best[0] else best
            if E - best[2] > 12: done = 1. # no gain any more
            if E % 5 == 0 or done >= 1: print(say, 'pass', E, 'test', round(float(v), 4), 'best', round(float(best[0]), 4), f'{time.time() - t0:.0f} s', flush=True)
    return best[1] if test else ema
def run(w, X, idx):
    X1 = jnp.asarray(np.concatenate([X, X[:1] * 0]), jnp.float32); out = np.zeros((len(X), w['o'].shape[1]), np.float32); f = jax.jit(gru)
    for i in batches(rows_of(idx), np.random.default_rng(0), 8192, False): y = np.asarray(f(w, X1[i], (i >= 0) * 1.)); k = i >= 0; out[i[k]] = y[k]
    return out
def put(w):
    """for write.py: outputs first, as the page has it"""
    return {k: np.asarray(v) for k, v in w.items()}
