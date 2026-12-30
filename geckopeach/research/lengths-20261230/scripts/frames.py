"""A second aligner: a small network says for each 5 ms which sound it is; then the best path through our sounds (a pause between two words is free). It learned the borders of our own voices, whose times are known exactly and were made wrong by chance (so it cannot learn a usual length), and real readers with the borders of align.py, later with its own.
  python3 frames.py <out.pkl> <minutes> <known.pkl> <readers.pkl or -> [start.pkl]     files: list of dict(y 16 kHz, words, b)
  from frames import Net; Net(file).align([dict(spk, id, y, words)]) -> as align.align"""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads=2')
import pickle, sys, time, numpy as np, jax, jax.numpy as jnp, optax
P = ['sil'] + 'AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH AH0 ER0 IH0 IY0'.split(); ID = {p: i for i, p in enumerate(P)}; HOP = 80; WIN = 320; NF = 512; BANDS = 48; BLANK = int(WIN / 2)
code = lambda p, s: ID[(lambda q: q + '0' if q + '0' in ID and not s else q)({'AX': 'AH', 'DX': 'T'}.get(p, p))]
def bank():
    m = lambda f: 2595 * np.log10(1 + f / 700); e = 700 * (10 ** (np.linspace(m(60), m(7600), BANDS + 2) / 2595) - 1); f = np.arange(NF // 2 + 1) * 16000 / NF; return np.maximum(0, np.minimum((f - e[:-2, None]) / (e[1:-1] - e[:-2])[:, None], (e[2:, None] - f) / (e[2:] - e[1:-1])[:, None]))
FB = bank(); H = np.hanning(WIN)
def feats(y):
    """step k is centred at (k + 0.5) x 5 ms"""
    y = y / np.sqrt((y ** 2).mean() + 1e-12) + np.random.default_rng(0).normal(0, 1e-3, len(y)); y = np.r_[y[0], y[1:] - .95 * y[:-1]]; n = len(y) // HOP; z = np.pad(y, (WIN // 2 - HOP // 2, WIN)); X = np.lib.stride_tricks.sliding_window_view(z, WIN)[::HOP][:n] * H; S = np.log(np.abs(np.fft.rfft(X, NF)) ** 2 @ FB.T + 1e-4); return ((S - S.mean(0)) / (S.std() + 1e-6)).astype(np.float32)
def init(rng, w=128, layers=5):
    r = lambda *s: jnp.asarray(rng.normal(size=s) / np.prod(s[:-1]) ** .5, jnp.float32); return dict(i=r(3, BANDS, w), ib=jnp.zeros(w), c=[dict(a=r(5, w, w), ab=jnp.zeros(w), o=r(1, w, w) * .3) for _ in range(layers)], o=jnp.zeros((1, w, len(P))), ob=jnp.zeros(len(P)))
DIL = [1, 1, 2, 2, 3] # sees 85 ms to each side
def conv(x, w, d=1): return jax.lax.conv_general_dilated(x, w, (1,), 'SAME', rhs_dilation=(d,), dimension_numbers=('NWC', 'WIO', 'NWC'))
def net(w, x, key=None):
    h = jax.nn.gelu(conv(x, w['i']) + w['ib'])
    for q, d in zip(w['c'], DIL):
        if key is not None: key, k = jax.random.split(key); h = h * jax.random.bernoulli(k, .9, (h.shape[0], 1, h.shape[2])) / .9
        h = h + conv(jax.nn.gelu(conv(h, q['a'], d) + q['ab']), q['o'])
    return conv(h, w['o']) + w['ob']
def labels(u, n):
    """share of each 5 ms step that belongs to each sound (soft at a border)"""
    L = np.zeros((n, len(P)), np.float32); c = [code(*p) for w in u['words'] for p in w]
    for k, (a, b) in zip(c, u['b']):
        a, b = a / .005, b / .005; i = np.arange(max(0, int(a)), min(n, int(np.ceil(b)))); L[i, k] += np.clip(np.minimum(i + 1, b) - np.maximum(i, a), 0, 1)
    L[:, 0] += np.maximum(0, 1 - L.sum(1)); return L / L.sum(1, keepdims=True)
def path(S, words, sil=-1.):
    """S: log likelihood of each step for each sound. States: a pause before each word and at the end (may be left out), the sounds."""
    st = []; first = []
    for w in words: st.append((0, True)); st += [(code(*p), False) for p in w]
    st.append((0, True)); n = len(st); E = S[:, [a for a, _ in st]]; opt = np.array([o for _, o in st]); T = len(S); D = np.full(n, -1e9); D[0] = E[0, 0]; D[1] = E[0, 1]; B = np.zeros((T, n), np.int8); can = np.r_[False, False, opt[1:-1]] # from i - 2, over a pause
    for t in range(1, T):
        a = np.r_[-1e9, D[:-1]]; b = np.where(can, np.r_[-1e9, -1e9, D[:-2]], -1e9); q = np.stack([D, a, b]); k = q.argmax(0); B[t] = k; D = q[k, np.arange(n)] + E[t]
    i = n - 1 if D[-1] > D[-2] else n - 2; r = np.zeros(T, int)
    for t in range(T - 1, -1, -1): r[t] = i; i -= B[t, i]
    F = [np.flatnonzero(r == i) for i in range(n) if not opt[i]]; return None if any(len(f) == 0 for f in F) else F, r, E, opt
class Net:
    def __init__(s, f): q = pickle.load(open(f, 'rb')) if isinstance(f, str) else f; s.w = jax.tree.map(jnp.asarray, q['w']); s.prior = q['prior']; s.f = jax.jit(net)
    def scores(s, y): x = feats(y); n = len(x); m = 256 * -(-n // 256); z = np.zeros((1, m, BANDS), np.float32); z[0, :n] = x; return np.asarray(jax.nn.log_softmax(s.f(s.w, z)[0, :n])) - .6 * s.prior
    def one(s, y, words):
        S = s.scores(y); F, r, E, opt = path(S, words)
        if F is None: return None
        b = []
        for f in F: b.append([f[0] * .005, (f[-1] + 1) * .005])
        b = np.array(b); ix = [i for i in range(len(opt)) if not opt[i]]
        # between two steps: where the two likelihoods cross
        for side, d in ((0, -1), (1, 1)):
            for j, i in enumerate(ix):
                t = F[j][0 if side == 0 else -1]; o = t + d
                if 0 <= o < len(r) and r[o] != i:
                    u = E[t, i] - E[t, r[o]]; v = E[o, r[o]] - E[o, i]
                    if u > 0 and v > 0: b[j, side] += d * .005 * np.clip(u / (u + v) - .5, -.5, .5)
        return b
    def align(s, U): return {u['id']: b for u in U for b in [s.one(np.asarray(u['y']), u['words'])] if b is not None}
def batch(D, rng, B=24, n=192):
    x = np.zeros((B, n, BANDS), np.float32); y = np.zeros((B, n, len(P)), np.float32); w = np.zeros((B, n), np.float32)
    for k in range(B):
        X, Y, g = D[rng.integers(len(D))]; a = rng.integers(0, max(1, len(X) - n + 1)); c = min(n, len(X)); x[k, :c] = X[a:a + c]; y[k, :c] = Y[a:a + c]; w[k, :c] = g
        x[k] += rng.normal(0, .25) + np.cumsum(rng.normal(0, .04, BANDS)); x[k] += rng.normal(0, rng.uniform(0, .15), x[k].shape)
        if rng.random() < .3: q = rng.uniform(.93, 1.07); i = np.clip(np.arange(BANDS) * q, 0, BANDS - 1); j = i.astype(int); f = i - j; x[k] = x[k][:, j] * (1 - f) + x[k][:, np.minimum(j + 1, BANDS - 1)] * f
        if rng.random() < .3: m = rng.integers(BANDS - 8); x[k, :, m:m + 8] = 0
    return x, y, w
def train(D, mins, w=None, say='', lr=2e-3):
    rng = np.random.default_rng(0); key = jax.random.PRNGKey(0); w = w or init(rng); o = optax.chain(optax.clip_by_global_norm(1.), optax.adam(1.)); st = o.init(w)
    @jax.jit
    def step(w, st, x, y, g, key, lr): v, d = jax.value_and_grad(lambda w: (optax.softmax_cross_entropy(net(w, x, key), y).mean(1) * g[:, 0]).mean())(w); u, st = o.update(d, st, w); return jax.tree.map(lambda p, v: p + lr * v, w, u), st, v
    t0 = time.time(); n = 0; l = []; ema = w
    while (a := (time.time() - t0) / 60 / mins) < 1: key, k = jax.random.split(key); w, st, v = step(w, st, *batch(D, rng), k, lr * (.03 + .97 * .5 * (1 + np.cos(np.pi * a)))); ema = jax.tree.map(lambda a, b: .995 * a + .005 * b, ema, w) if n > 300 else w; l.append(v); n += 1
    print(say, n, 'steps, loss', round(float(np.mean(l[-200:])), 4), flush=True); return jax.tree.map(np.asarray, ema)
def data(U, g=1.): return [(X, labels(u, len(X)), g) for u in U for X in [feats(np.asarray(u['y']))]]
def prior(D): return np.log(np.concatenate([y for _, y, _ in D]).mean(0) + 1e-4)
if __name__ == '__main__':
    out, mins, kn, rd, *start = sys.argv[1:]; K = data(pickle.load(open(kn, 'rb'))); R = data(pickle.load(open(rd, 'rb')), .5) if rd != '-' else []; print('known', len(K), 'readers', len(R), flush=True); D = K * max(1, round(len(R) / max(1, len(K)))) + R; w = train(D, float(mins), jax.tree.map(jnp.asarray, pickle.load(open(start[0], 'rb'))['w']) if start else None, os.path.basename(out), 1e-3 if start else 2e-3); pickle.dump(dict(w=w, prior=prior(D)), open(out, 'wb'))
