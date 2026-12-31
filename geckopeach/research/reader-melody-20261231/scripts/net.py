"""A network that knows how the melodies of readers differ, and draws one (jax). Two parts: `enc` reads the text in both directions (as the networks of the page: readBothWays), `dec` goes from syllable to syllable, sees the
four pitch values of the syllable before, and says how probable each melody of this syllable is. Used by train.py and draw.py; in the browser: reader-melody.js."""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads=2')
import jax, jax.numpy as jnp, numpy as np
K = 4; E = 48; Hd = 64 # parts of the mixture; numbers for each syllable; memory of dec
B = np.array([[.5, .5, .5, .5], [-.6708, -.2236, .2236, .6708], [.5, -.5, -.5, .5], [-.2236, .6708, -.6708, .2236]], np.float32) # four pitch values -> level, slope, bend, rest (orthonormal)
def fresh(rng, n, h=96):
    r = lambda i, o, g=1.: jnp.asarray(rng.normal(size=(i, o)) * g / i ** .5, jnp.float32); d = h // 2; w = dict(a=r(n, h), ab=jnp.zeros(h), o=r(h, E), l=r(n, E, .3), ob=jnp.zeros(E))
    for j in range(4): w[f'W{j}'] = r(h, 3 * d); w[f'U{j}'] = r(d, 3 * d); w[f'b{j}'] = jnp.concatenate([jnp.full(d, -1.), jnp.zeros(2 * d)])
    m = E + 6; w.update(DW=r(m, 3 * Hd), DU=r(Hd, 3 * Hd), Db=jnp.concatenate([jnp.full(Hd, -1.), jnp.zeros(2 * Hd)]), h1=r(Hd + E, 48), h1b=jnp.zeros(48), p0=r(48, 3 * K, .1), p0b=jnp.concatenate([jnp.zeros(K), jnp.linspace(-1.5, 1.5, K), jnp.full(K, -.3)]), h2=r(48 + 1, 32), h2b=jnp.zeros(32), p1=r(32, 9, .1), p1b=jnp.asarray([0, 0, 0, -.6, 0, .6, -1, -1, -1.]), h3=r(48 + 2, 24), h3b=jnp.zeros(24), p2=r(24, 4, .1), p2b=jnp.asarray([0, 0, -1.5, -1.8])); return w
def gate(v, s, U):
    d = U.shape[0]; u = jax.nn.sigmoid(v[:, :d] + s @ U[:, :d]); r = jax.nn.sigmoid(v[:, d:2 * d] + s @ U[:, d:2 * d]); return (1 - u) * s + u * jnp.tanh(v[:, 2 * d:] + (r * s) @ U[:, 2 * d:])
def encode(w, x, on, key=None, p=0.):
    k = jax.random.split(key, 4) if key is not None else [None] * 4; dr = lambda v, k, q: v if k is None else v * jax.random.bernoulli(k, 1 - q, v.shape) / (1 - q); m = jnp.swapaxes(on, 0, 1)[:, :, None]
    def one(j, h, back):
        U = w[f'U{j}']; z = jnp.swapaxes(h @ w[f'W{j}'] + w[f'b{j}'], 0, 1); f = lambda s, q: (lambda n: (n, n))(q[1] * gate(q[0], s, U) + (1 - q[1]) * s); return jnp.swapaxes(jax.lax.scan(f, jnp.zeros((h.shape[0], U.shape[0])), (z, m), reverse=back)[1], 0, 1)
    x = dr(x, k[0], p / 3); h = jnp.tanh(x @ w['a'] + w['ab'])
    for j in (0, 2): h = h + jnp.concatenate([one(j, dr(h, k[1 + j // 2], p), False), one(j + 1, dr(h, k[1 + j // 2], p), True)], -1)
    return dr(h, k[3], p) @ w['o'] + x @ w['l'] + w['ob']
def head1(w, s, e): return jnp.tanh(jnp.concatenate([s, e], -1) @ w['h1'] + w['h1b'])
def parts(q, k): return jax.nn.log_softmax(q[..., :k]), q[..., k:2 * k], jnp.maximum(q[..., 2 * k:], -2.5)
def logp(c, q): l, m, s = q; return jax.scipy.special.logsumexp(l - s - .5 * ((c[..., None] - m) * jnp.exp(-s)) ** 2, -1) - .919
def seen(e, y, start): return jnp.concatenate([e, y, start], -1)
def loss(w, x, y, o, on, key=None, p=0.):
    """minus ln p for each syllable; y in units of 3 semitones, also between the measured places; o: 1 = measured"""
    e = encode(w, x, on, key, p); before = jnp.concatenate([y[:, :1] * 0, y[:, :-1]], 1); start = jnp.zeros(y.shape[:2]).at[:, 0].set(1.); two = jnp.concatenate([y[:, :2].mean(-1) * 0, y[:, :-2].mean(-1)], 1)
    if key is not None: k = jax.random.split(jax.random.fold_in(key, 7), 3); before = before + .12 * jax.random.normal(k[0], before.shape); before = before * jax.random.bernoulli(k[1], .92, before.shape[:2])[..., None]
    z = jnp.swapaxes(jnp.concatenate([e, before, two[..., None], start[..., None]], -1) @ w['DW'] + w['Db'], 0, 1); f = lambda s, v: (lambda n: (n, n))(gate(v, s, w['DU'])); s = jnp.swapaxes(jax.lax.scan(f, jnp.zeros((x.shape[0], Hd)), z)[1], 0, 1)
    h = head1(w, s, e)
    if key is not None: h = h * jax.random.bernoulli(k[2], 1 - p, h.shape) / (1 - p)
    c = y @ B.T; a = logp(c[..., 0], parts(h @ w['p0'] + w['p0b'], K)); g = jnp.tanh(jnp.concatenate([h, c[..., :1]], -1) @ w['h2'] + w['h2b']); b = logp(c[..., 1], parts(g @ w['p1'] + w['p1b'], 3)); q = jnp.tanh(jnp.concatenate([h, c[..., :2]], -1) @ w['h3'] + w['h3b']) @ w['p2'] + w['p2b']; ls = jnp.maximum(q[..., 2:], -3); d = (-ls - .5 * ((c[..., 2:] - q[..., :2]) * jnp.exp(-ls)) ** 2 - .919).sum(-1)
    n = o.sum(-1); u = (n >= 2) * 1. * on; v = (n == 4) * 1. * on; return -(a * u + (b + d) * v), u, jnp.stack([a * u, b * v, d * v])
def draw(w, x, on, key, T=1., T1=1., mean=False):
    """one melody for each row of x, [rows, syllables, 4]; T, T1: how much chance (1 = as in the readers) in the level, and in the movement inside a syllable; mean: the middle in place of chance; also ln p of the drawn levels"""
    e = encode(w, x, on); n = x.shape[0]
    def pick(k, q, T):
        l, m, s = q
        if mean: j = jnp.exp(l); return (j * m).sum(-1)
        a, b = jax.random.split(k); i = jax.random.categorical(a, l / max(T, .05) ** 2)[..., None]; m, s = [jnp.take_along_axis(v, i, -1)[..., 0] for v in (m, s)]; return m + T * jnp.exp(s) * jnp.clip(jax.random.normal(b, m.shape), -2.5, 2.5)
    def f(S, q):
        s, y, y2, start = S; e, on, k = q; k = jax.random.split(k, 4); s = gate(jnp.concatenate([e, y, y2[:, None], start], -1) @ w['DW'] + w['Db'], s, w['DU']); h = head1(w, s, e); r = parts(h @ w['p0'] + w['p0b'], K); c0 = jnp.clip(pick(k[0], r, T), -7, 7); g = jnp.tanh(jnp.concatenate([h, c0[:, None]], -1) @ w['h2'] + w['h2b']); c1 = pick(k[1], parts(g @ w['p1'] + w['p1b'], 3), T1)
        q = jnp.tanh(jnp.concatenate([h, c0[:, None], c1[:, None]], -1) @ w['h3'] + w['h3b']) @ w['p2'] + w['p2b']; c = q[:, :2] + (0 if mean else T1) * jnp.exp(jnp.maximum(q[:, 2:], -3)) * jnp.clip(jax.random.normal(k[2], (n, 2)), -2, 2); v = jnp.concatenate([c0[:, None], c1[:, None], c], -1) @ B; return (s, v, y.mean(-1), start * 0), (v, logp(c0, r) * on)
    v, l = jax.lax.scan(f, (jnp.zeros((n, Hd)), jnp.zeros((n, 4)), jnp.zeros(n), jnp.ones((n, 1))), (jnp.swapaxes(e, 0, 1), on.T, jax.random.split(key, x.shape[1])))[1]; return jnp.swapaxes(v, 0, 1), l.sum(0)
