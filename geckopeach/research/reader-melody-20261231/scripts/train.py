"""python3 train.py <out.pkl> <minutes> <dev prefix> <train prefix,...>     DROP=words,place,kind: without these inputs; NODEC=1: dec does not see the syllable before; WIDE=96; SEED
Learns net.py from all sentences of the readers. The weights with the best result on the other readers of dev count."""
import os, pickle, sys, time; from net import *; import optax; from tables import Table, UNIT
DROP = set(os.environ.get('DROP', '').split(',')) - {''}; WIDE = int(os.environ.get('WIDE', 96)); SEED = int(os.environ.get('SEED', 0)); LR = 2e-3
SIZES = np.array([12, 24, 48, 100, 240])
def inputs(T, readers=None):
    """whole numbers / 40; then: woman, has a sentence before it in the paragraph, its height, its end (units of 3 semitones); y: also the places between the measured ones"""
    n0, n1 = T.n; x = T.x.astype(np.int16); g = T.g[T.i] == 'F'; F = T.first; mean = lambda v, o: (v * o).sum() / o.sum() if o.sum() else 0.; H = np.array([mean(T.y[a:b], T.o[a:b]) for a, b in zip(F[:-1], F[1:])]); Z = np.array([mean(T.y[max(a, b - 2):b], T.o[max(a, b - 2):b]) for a, b in zip(F[:-1], F[1:])]); at = {(q['reader'], q['id'].rsplit('_', 1)[0], q['index']): j for j, q in enumerate(T.S)}; P = np.zeros((len(T.S), 3))
    for j, q in enumerate(T.S):
        b = at.get((q['reader'], q['id'].rsplit('_', 1)[0], q['index'] - 1))
        if b is not None: P[j] = 1, H[b] / UNIT, Z[b] / UNIT
    m = np.c_[40 * g, np.round(40 * np.clip(P[T.i], -3, 3))].astype(np.int8)
    kind, words, place = slice(n0, n0 + 21), slice(n0 + 21, n0 + n1 - 7), slice(n0 + n1 - 7, n0 + n1)
    for k, s in dict(kind=kind, words=words, place=place).items():
        if k in DROP: x[:, s] = 0
    if 'before' in DROP: m[:, 1:] = 0
    return np.c_[x, m].astype(np.int8)
def between(T):
    """the pitch at the places where none was measured: a line between the neighbours, in units"""
    y = T.y.reshape(-1).copy(); o = T.o.reshape(-1) > 0; i = np.repeat(T.i, 4); F = np.flatnonzero(np.r_[True, np.diff(i) > 0, True])
    for a, b in zip(F[:-1], F[1:]):
        k = o[a:b]
        if k.any() and not k.all(): z = np.flatnonzero(k); y[a:b] = np.interp(np.arange(b - a), z, y[a:b][z])
    return y.reshape(-1, 4) / UNIT
def batches(first, size, rng, B, many, times=None):
    q = np.searchsorted(SIZES, size); L = []
    for j, t in enumerate(SIZES):
        k = np.flatnonzero((q == j) & (size > 1)); k = k if times is None else np.repeat(k, times[k]); k = rng.permutation(k); c = max(4, B // t)
        for a in range(0, len(k), c): i = np.resize(k[a:a + c], c) if many else k[a:a + c]; e = first[i][:, None] + np.arange(t); L.append(np.where(np.arange(t) < size[i][:, None], e, -1))
    return [L[i] for i in rng.permutation(len(L))]
class Data:
    def __init__(s, *prefix): s.T = T = Table(*prefix); z = lambda a: np.concatenate([a, a[:1] * 0]); s.x, s.y, s.o = z(inputs(T)), z(between(T)), z(T.o); s.first, s.size = T.first[:-1], np.diff(T.first); ok = np.array([r in T.who for r in T.reader]); s.size = np.where(ok, s.size, 0)
    def more(s, k): from measures import kind; return np.where([kind(q) in ('yn', 'wh', 'say') for q in s.T.S], k, 1) # questions are only 3 % of the text: they come k times in each pass
    def at(s, i): return s.x[i].astype(np.float32) / 40, s.y[i], s.o[i], (i >= 0).astype(np.float32)
if __name__ == '__main__':
    out, mins, dev, tr = sys.argv[1], float(sys.argv[2]), sys.argv[3], sys.argv[4].split(','); D, L = Data(dev), Data(*tr); print('dev', len(D.T.S), 'learn', len(L.T.S), 'sentences', len(L.y), 'syllables', len(L.T.who), 'readers', L.T.width, 'inputs', L.x.shape[1], 'without', DROP, flush=True)
    times = L.more(int(os.environ.get('ASK', 5))); print('questions', (times > 1).sum()); rng = np.random.default_rng(SEED); key = jax.random.PRNGKey(SEED); w = fresh(rng, L.x.shape[1], WIDE)
    if os.environ.get('NODEC'): w['DW'] = w['DW'].at[E:].set(0.)
    o = optax.chain(optax.clip_by_global_norm(1.), optax.scale_by_adam(b2=.99), optax.add_decayed_weights(.02, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t))); st = o.init(w); no = bool(os.environ.get('NODEC'))
    def step(w, e, st, x, y, m, on, key, lr):
        v, g = jax.value_and_grad(lambda w: (lambda l: l[0].sum() / l[1].sum())(loss(w, x, y, m, on, key, .15)))(w); u, st = o.update(g, st, w); w = jax.tree.map(lambda p, v: p - lr * v, w, u)
        if no: w['DW'] = w['DW'].at[E:].set(0.)
        return w, jax.tree.map(lambda a, b: .995 * a + .005 * b, e, w), st, v
    step = jax.jit(step); val = jax.jit(lambda w, x, y, m, on: (lambda l: (l[0].sum(), l[1].sum(), l[2].sum((1, 2))))(loss(w, x, y, m, on))); tb = batches(D.first, D.size, np.random.default_rng(1), 4096, False)
    def score(w): r = [jax.device_get(val(w, *D.at(i))) for i in tb]; n = sum(v[1] for v in r); return sum(v[0] for v in r) / n, -sum(v[2] for v in r) / n
    t0 = time.time(); e = w; best = None; pas = 0; n = 0; done = 0; big = np.arange(0)
    while done < 1:
        pas += 1
        for i in batches(L.first, L.size, rng, 2048, True, times):
            key, q = jax.random.split(key); done = (time.time() - t0) / 60 / mins; w, e2, st, v = step(w, e, st, *L.at(i), q, LR * min(1, n / 300) * (.02 + .98 * .5 * (1 + np.cos(np.pi * min(1, done))))); n += 1; e = e2 if n > 200 else w
            if done >= 1: break
            if n % 1000 == 0 or n == 300: s = score(e); best = (s[0], e, n) if best is None or s[0] < best[0] else best; print(f'step {n} pass {pas} {time.time() - t0:.0f} s: other readers {s[0]:.4f} (level {s[1][0]:.4f} slope {s[1][1]:.4f} bend {s[1][2]:.4f}), learning {float(v):.4f}', flush=True)
    s = score(e); best = (s[0], e, n) if best is None or s[0] < best[0] else best; print(f'end: step {n} {s[0]:.4f} {np.round(s[1], 4)}; best {best[0]:.4f} at {best[2]}', flush=True); pickle.dump(dict(w={k: np.asarray(v) for k, v in best[1].items()}, width=L.T.width, drop=sorted(DROP), dev=float(best[0])), open(out, 'wb'))
