"""My own targets, fits and scores (check.md, section 3, B to E and H). Nothing of ../../scripts is used; only the tables (inputs, pitch, today's networks) are shared.
  python3 mine.py fit <name> <a|lm mode s, w, x> [seed]      NEAR=1: one layer over the syllable and four on each side, one layer out; NOTIME=1: no lengths and no pauses of the reader; PART=.5: these readers (the same choice as read.py); DIM=192
  python3 mine.py score <set,set> <arm,arm,...> <reference arm>     an arm = names with +  (r p h m = today's networks); the straight mix is fitted on dev.clean"""
import json, os, sys, time, zlib, numpy as np
S = '/tmp/claude-0/s/771556418488/scratchpad'; W = S + '/probechk'; F = os.environ.get('F', '/dev/shm/pchk')
AT = {**{f'tr{i}': f'{S}/melody2/tab/tr{i}' for i in range(4)}, 'dev': S + '/melody2/tab/dev', 'test': S + '/melody2/tab/test', 'arctic': S + '/melody2/tab/arctic', 'new': S + '/slidechk/tab/new', 'nr': S + '/endschk/tab/nr', 'same': S + '/probe/tab/same', 'fresh': W + '/tab/fresh'}
MEAN = dict(dev=S + '/ends/m-dev.npy', test=S + '/ends/m-test.npy', arctic=S + '/ends/m-arctic.npy', new=S + '/ends/m-new.npy', nr=S + '/endschk/m-nr.npy', same=S + '/probe/m-same.npy', fresh=W + '/m-fresh.npy')
TIMES = [42, 43, 44] + [45 + 7 * d + 5 for d in range(5)] + [80 + k for k in (0, 1, 2, 3, 10, 11, 12, 13)] + [94 + k for k in (0, 1, 2, 3, 4, 6)]
U = np.array([-1.5, -.5, .5, 1.5]) / 3
def shape(y, o):
    """four points and which were measured -> mean, movement from first to last point (straight line), number of points"""
    n = o.sum(1); d = np.maximum(n, 1); m = (y * o).sum(1) / d; c = (U - ((U * o).sum(1) / d)[:, None]) * o; return m, (c * y).sum(1) / np.maximum((c * U).sum(1), 1e-6), n
def centre(v, i, k): n = i.max() + 1; return v - (np.bincount(i, v * k, n) / np.maximum(np.bincount(i, k, n), 1))[i]
class Set:
    def __init__(s, n):
        Z = np.load(AT[n] + '.npz'); s.Q = json.load(open(AT[n] + '.json'))['sentences']; s.name = n; s.i = Z['i']; s.x = Z['x']; y = Z['y'].astype(float); o = Z['o'].astype(float); s.who = np.array([q['reader'] for q in s.Q]); w = s.who[s.i]; g = {}; s.ok = np.zeros(len(y), bool)
        for r in np.unique(w):
            k = np.flatnonzero(w == r); v = y[k][o[k] > 0]
            if len(v) < 200: continue
            q = np.median(v); o[k] *= np.abs(y[k] - q) < 11; v = y[k][o[k] > 0]; g[r] = 'M' if q < 7.6 else 'F'; y[k] = (y[k] - np.median(v)) / v.std(); s.ok[k] = True # each reader: his middle 0, his spread 1
        s.sex = np.array([g.get(r, '-') for r in w]); h, v, n4 = shape(y, o); s.kh = s.ok & (n4 >= 2); c = np.bincount(s.i, s.kh, s.i.max() + 1); s.kh &= c[s.i] >= 4; s.kv = s.ok & (n4 >= 3) & s.kh; s.full = n4 == 4; s.h = np.where(s.kh, centre(h, s.i, s.kh), 0); s.v = np.where(s.kv, v, 0); s.raw = np.where(s.kh, h, 0)
        c = np.cumsum([0] + [len(q['words']) for q in s.Q]); s.word = np.concatenate([q['of'] for q in s.Q]) + c[s.i]; s.a, s.b = c[:-1][s.i], c[1:][s.i] - 1; s.nw = c[-1]; s.Z = Z; s.p = {}
    def now(s, k):
        """today's networks -> height in the sentence, movement"""
        if k in 'rph': O = s.Z['ours'].astype(float); j = 4 * 'rph'.index(k); y = np.where((s.sex == 'F')[:, None], O[:, j:j + 4], O[:, 12 + j:16 + j])
        else: y = np.load(MEAN[s.name]).astype(float)
        h, v, _ = shape(y, np.ones_like(y)); return np.c_[h, v] / 3
    def get(s, k):
        if k not in s.p:
            f = f'{W}/fits/{k}.npz'; v = s.now(k) if len(k) == 1 and not os.path.exists(f) else np.load(f)[s.name].astype(float)[:, :2]; v = v.copy(); v[:, 0] = centre(v[:, 0], s.i, s.kh); s.p[k] = v
        return s.p[k]
def mixes(arms, sets):
    """{arm: {set: rows x 2}}: for each sex and each of height and movement a straight mix fitted on dev"""
    D = sets['dev']; R = {}
    for a in arms:
        N = a.split('+'); R[a] = {n: np.zeros((len(q.h), 2)) for n, q in sets.items()}
        for j, (t, k) in enumerate(((D.h, D.kh), (D.v, D.kv))):
            for g in 'FM':
                z = k & (D.sex == g); A = np.c_[tuple(D.get(n)[z, j] for n in N) + (np.ones(z.sum()),)]; c = np.linalg.solve(A.T @ A + 1e-3 * len(A) * 1e-3 * np.eye(len(N) + 1), A.T @ t[z])
                for n, q in sets.items(): u = q.sex == g; R[a][n][u, j] = np.c_[tuple(q.get(m)[u, j] for m in N) + (np.ones(u.sum()),)] @ c
    return R
def sums(q, P, group, pick=None):
    """for each group: error, whole of height; error, whole of movement"""
    u, i = np.unique(group, return_inverse=True); O = []
    for j, (t, k) in enumerate(((q.h, q.kh), (q.v, q.kv))): k = k if pick is None else k & pick; m = t[k].mean(); O += [np.bincount(i[k], (t[k] - P[k, j]) ** 2, len(u)), np.bincount(i[k], (t[k] - m) ** 2, len(u))]
    return np.stack(O, 1)
def E(M): t = M.sum(-2); h, v = 1 - t[..., 0] / t[..., 1], 1 - t[..., 2] / t[..., 3]; return np.stack([h, v, (h + v) / 2], -1)
def compare(names, arms, ref, pick=None, group=None, show=True):
    sets = {n: Set(n) for n in dict.fromkeys(['dev', *names])}; R = mixes(dict.fromkeys(arms + [ref]), sets); G = lambda q: q.who[q.i] if group is None else group(q); X = {a: np.concatenate([sums(sets[n], R[a][n], G(sets[n]), None if pick is None else pick(sets[n])) for n in names]) for a in R}; k = np.random.default_rng(1).integers(0, len(X[ref]), (2000, len(X[ref]))); B = {a: E(v[k]) for a, v in X.items()}; out = {}
    if show: print(f'{"+".join(names)}: {len(X[ref])} groups, {sum(int((sets[n].kh if pick is None else sets[n].kh & pick(sets[n])).sum()) for n in names)} syllables\n| arm | height | movement | E | ratio to `{ref}` | difference |\n|---|---|---|---|---|---|')
    for a in arms:
        v = E(X[a]); w = E(X[ref]); out[a] = (*v, v[2] / w[2], (B[a][:, 2] / B[ref][:, 2]).std(), v[2] - w[2], (B[a][:, 2] - B[ref][:, 2]).std())
        if show: print(f'| `{a}` | {v[0]:.3f} ({B[a][:, 0].std():.3f}) | {v[1]:.3f} ({B[a][:, 1].std():.3f}) | {v[2]:.4f} | {out[a][3]:.3f} ({out[a][4]:.3f}) | {out[a][5]:+.4f} ({out[a][6]:.4f}) |', flush=True)
    return out
def fit(name, lm, seed):
    os.environ.setdefault('XLA_FLAGS', f'--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads={os.environ.get("NT", 2)}'); import jax, jax.numpy as jnp, optax
    near = int(os.environ.get('NEAR', 0)); nt = int(os.environ.get('NOTIME', 0)); part = float(os.environ.get('PART', 1)); dim = int(os.environ.get('DIM', 384)); H = int(os.environ.get('H', 320)); SHIFT = range(-4, 5) if near else (0,); DROP = float(os.environ.get('DROP', .5)); steps = int(os.environ.get('STEPS', 2600)); BS = 2048
    def load(n):
        q = Set(n); q.X = np.c_[q.x, 40 * (q.sex == 'F')].astype(np.int8); q.Z = None
        if nt: q.X[:, TIMES] = 0
        if lm != 'a': L = np.load(f'{F}/M{lm}-{n}.npy')[:, :dim]; q.L = np.r_[L, np.zeros((1, dim), L.dtype)]; e = len(L); q.J = np.stack([q.word, np.where(q.word > q.a, q.word - 1, e), np.where(q.word < q.b, q.word + 1, e)], 1)
        q.Y = np.c_[q.h, q.v].astype(np.float32); q.O = np.c_[q.kh, q.kv].astype(np.float32); return q
    def feed(q, i):
        o = []
        for d in SHIFT:
            j = np.clip(i + d, 0, len(q.i) - 1); in_ = (q.i[j] == q.i[i])[:, None]; o.append(q.X[j].astype(np.float32) / 40 * in_)
            if near and d: o.append(1. - in_) # this neighbour is not there
        x = np.concatenate(o, 1)
        if lm == 'a': return x, np.zeros((len(i), 0), np.float32)
        z = [.3 * q.L[q.J[i]].astype(np.float32).reshape(len(i), 3 * q.L.shape[1])]
        if near: z += [.3 * q.L[np.where(q.i[np.clip(i + d, 0, len(q.i) - 1)] == q.i[i], q.word[np.clip(i + d, 0, len(q.i) - 1)], len(q.L) - 1)].astype(np.float32)[:, :128] for d in SHIFT if d]
        return x, np.concatenate(z, 1)
    T = [load(f'tr{k}') for k in range(4)]; off = np.cumsum([0] + [len(q.i) for q in T]); use = np.concatenate([q.kh & np.array([zlib.crc32(r.encode()) % 1000 < 1000 * part for r in q.who])[q.i] for q in T]); rows = np.flatnonzero(use); D = load('dev'); kd = D.kh | D.kv
    def batch(r): r = np.sort(r); o = []; [o.append((*feed(q, r[(r >= a) & (r < b)] - a), q.Y[r[(r >= a) & (r < b)] - a], q.O[r[(r >= a) & (r < b)] - a])) for q, a, b in zip(T, off, off[1:])]; return [np.concatenate(v) for v in zip(*o)]
    x, z, _, _ = batch(rows[:4]); n1, n2 = x.shape[1], z.shape[1]; k = jax.random.split(jax.random.PRNGKey(seed + 50), 3); w = dict(A=.7 * jax.random.normal(k[0], (n1, H)) / n1 ** .5, B=.7 * jax.random.normal(k[1], (n2, H)) / max(n2, 1) ** .5, a=jnp.zeros(H), C=jnp.zeros((H, 2)), c=jnp.zeros(2))
    def net(w, x, z, key=None):
        if key is not None: k = jax.random.split(key, 3); x = x * jax.random.bernoulli(k[0], .93, x.shape) / .93; z = z * jax.random.bernoulli(k[1], 1 - DROP, z.shape) / (1 - DROP)
        h = jax.nn.silu(x @ w['A'] + z @ w['B'] + w['a']); h = h if key is None else h * jax.random.bernoulli(k[2], .75, h.shape) / .75; return h @ w['C'] + w['c']
    sc = optax.warmup_cosine_decay_schedule(0, 2e-3, 200, steps, 2e-5); opt = optax.adamw(sc, weight_decay=.1, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t)); st = opt.init(w); g = jax.jit(net)
    @jax.jit
    def step(w, e, st, x, z, y, o, key): l, d = jax.value_and_grad(lambda w: ((net(w, x, z, key) - y) ** 2 * o * jnp.array([1., 1.5])).mean())(w); u, st = opt.update(d, st, w); w = optax.apply_updates(w, u); return w, jax.tree.map(lambda a, b: .995 * a + .005 * b, e, w), st
    def say(w, q): return np.concatenate([np.asarray(g(w, *feed(q, np.arange(a, min(a + 8192, len(q.i)))))) for a in range(0, len(q.i), 8192)])
    e = w; best = None; key = jax.random.PRNGKey(seed); rng = np.random.default_rng(seed + 9); P = rng.permutation(rows); at = 0; every = steps // 13
    for n in range(1, steps + 1):
        if at + BS > len(P): P = rng.permutation(rows); at = 0
        key, q = jax.random.split(key); w, e, st = step(w, e, st, *batch(P[at:at + BS]), q); at += BS
        if n % every == 0 and n > steps * .3:
            y = say(e, D); y[:, 0] = centre(y[:, 0].astype(float), D.i, D.kh); v = E(sums(D, y, D.i))[2]
            if best is None or v > best[0]: best = (v, n, e)
    os.makedirs(W + '/fits', exist_ok=True); O = {'dev': say(best[2], D)}
    for n in ('fresh', 'test', 'arctic', 'same', 'new', 'nr'):
        if lm == 'a' or os.path.exists(f'{F}/M{lm}-{n}.npy'): O[n] = say(best[2], load(n))
    np.savez(f'{W}/fits/{name}.npz', **{k: v.astype(np.float32) for k, v in O.items()}); print(f'{name}: inputs {n1}+{n2}, rows {len(rows)}, best on dev {best[0]:.4f} at step {best[1]} of {steps}, processor time {time.process_time() / 60:.1f} min', flush=True)
if __name__ == '__main__':
    if sys.argv[1] == 'fit': fit(sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 0)
    else: compare(sys.argv[2].split(','), sys.argv[3].split(','), sys.argv[4])
