"""A small fit of two layers on the inputs of our network, with or without the outputs of a language model.
  python3 fit.py <arm> [seed]      arm: a, or a language model and its mode, e.g. S-s, M-x, S-c, T-s, M-o (o = the outputs of another sentence); PARTS=.125: only this part of the readers of train.clean.100
  -> <fits>/<arm>[-part]-<seed>.npz: for dev, test, new, nr, arctic: columns height in the sentence, movement, height, four points"""
import os; NT = os.environ.get('NT', '4'); os.environ.setdefault('XLA_FLAGS', f'--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads={NT}')
import sys, time, jax, jax.numpy as jnp, numpy as np, optax; from common import *
arm = sys.argv[1]; seed = int(sys.argv[2]) if len(sys.argv) > 2 else 0; part = float(os.environ.get('PARTS', 1)); HID = int(os.environ.get('HID', 384)); EP = int(os.environ.get('EPOCHS', 12)); BS = 2048; WD = float(os.environ.get('WD', .05)); DROP = float(os.environ.get('DROP', .3)); LR = float(os.environ.get('LR', 1e-3)); TAG = os.environ.get('TAG', '')
def load(*n):
    q = Part(*n, ours=False); x = q.T.x; x = np.c_[x, 40 * (q.sex == 'F')].astype(np.int8); q.L = None
    if arm != 'a':
        m, mode = arm.split('-'); L = q.lm(m, 's' if mode == 'o' else mode)
        if mode == 'o': # each sentence gets the words of another sentence (next in a random row), stretched to its length
            w0 = np.cumsum([0] + [len(s['words']) for s in q.T.S]); k = np.random.default_rng(5).permutation(len(q.T.S)); nx = np.empty(len(k), int); nx[k] = np.roll(k, 1); L = L[np.concatenate([w0[b] + np.arange(w0[a + 1] - w0[a]) % (w0[b + 1] - w0[b]) for a, b in enumerate(nx)])]
        q.L = np.r_[L, np.zeros((1, L.shape[1]), L.dtype)]; q.W = np.stack([q.word, np.where(q.word > q.first_w, q.word - 1, len(L)), np.where(q.word < q.last_w, q.word + 1, len(L))], 1)
    q.X = x; mean = np.where(q.oh, q.h - q.hc, 0); q.Y = np.c_[q.hc, q.v, q.h, q.T.y - mean[:, None]].astype(np.float32); q.O = np.c_[q.oh, q.ov, q.oh, q.T.o * q.oh[:, None]].astype(np.float32); return q
TR = load('tr0', 'tr1', 'tr2', 'tr3'); E = {n: load(n) for n in ('dev', 'test', 'new', 'nr', 'arctic', 'same')}
use = TR.O.sum(1) > 0
if part < 1: R = np.unique(TR.reader); R = R[np.random.default_rng(100 + seed).permutation(len(R))]; use &= np.isin(TR.reader, R[:round(part * len(R))])
rows = np.flatnonzero(use); sd = np.array([(TR.Y[:, j][TR.O[:, j] > 0]).std() for j in range(7)]); mu = np.array([(TR.Y[:, j][TR.O[:, j] > 0]).mean() for j in range(7)]); G = np.array([1, 1, .3, .1, .1, .1, .1])
def feed(q, i): x = q.X[i].astype(np.float32) / 40; return x if q.L is None else np.concatenate([x, .3 * q.L[q.W[i]].astype(np.float32).reshape(len(i), -1)], 1)
nx = 201; nin = feed(TR, rows[:2]).shape[1]; key = jax.random.PRNGKey(seed); k = jax.random.split(key, 2); w = dict(A=jax.random.normal(k[0], (nin, HID)) / nin ** .5, a=jnp.zeros(HID), B=jnp.zeros((HID, 7)), b=jnp.zeros(7), C=jnp.zeros((nin, 7)))
def net(w, x, key=None):
    if key is not None: k = jax.random.split(key, 3); q = jnp.concatenate([jax.random.bernoulli(k[0], .95, (len(x), nx)) / .95, jax.random.bernoulli(k[1], 1 - DROP, (len(x), nin - nx)) / (1 - DROP)], 1) if nin > nx else jax.random.bernoulli(k[0], .95, x.shape) / .95; x = x * q
    h = jax.nn.gelu(x @ w['A'] + w['a']); h = h if key is None else h * jax.random.bernoulli(k[2], .8, h.shape) / .8; return h @ w['B'] + w['b'] + x @ w['C']
steps = max(1500, EP * len(rows) // BS); lr = optax.warmup_cosine_decay_schedule(0, LR, min(300, steps // 6), steps, LR * .02); opt = optax.adamw(lr, b2=.99, weight_decay=WD, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t)); st = opt.init(w)
@jax.jit
def step(w, e, st, x, y, o, key, r): v, g = jax.value_and_grad(lambda w: ((net(w, x, key) - y) ** 2 * o * G).sum() / len(x))(w); u, st = opt.update(g, st, w); w = optax.apply_updates(w, u); return w, jax.tree.map(lambda a, b: r * a + (1 - r) * b, e, w), st, v
f = jax.jit(net)
def predict(w, q): return np.concatenate([np.asarray(f(w, feed(q, np.arange(a, min(a + 8192, len(q.X)))))) for a in range(0, len(q.X), 8192)]) * sd + mu
def shares(q, y): r = []; [r.append(1 - ((q.Y[k, j] - y[k, j]) ** 2).sum() / ((q.Y[k, j] - q.Y[k, j].mean()) ** 2).sum()) for j in (0, 1, 2) for k in [q.O[:, j] > 0]]; return np.array(r)
rng = np.random.default_rng(seed); t0 = time.time(); e = w; best = None; n = 0; pas = 0; every = max(125, steps // 12) if part == 1 else 125; print(arm, 'rows', len(rows), 'readers', len(np.unique(TR.reader[rows])), 'inputs', nin, 'steps', steps, flush=True)
while n < steps:
    p = rng.permutation(rows); pas += 1
    for a in range(0, len(p) - BS + 1, BS):
        i = np.sort(p[a:a + BS]); key, q = jax.random.split(key); w, e, st, v = step(w, e, st, feed(TR, i), (TR.Y[i] - mu) / sd, TR.O[i], q, min(.998, n / (n + 9))); n += 1
        if n % every == 0 and n > (steps // 4 if part == 1 else 200) or n == steps:
            s = shares(E['dev'], predict(e, E['dev'])); c = s[:2].mean(); print(f'  {n} pass {pas} {time.time() - t0:.0f} s dev', s.round(4), flush=True)
            if best is None or c > best[0]: best = (c, e, n)
        if n >= steps: break
os.makedirs(P, exist_ok=True); name = arm + (f'-{part:g}' if part < 1 else '') + TAG + f'-{seed}'; np.savez(f'{P}/{name}.npz', **{k: predict(best[1], q).astype(np.float32) for k, q in E.items()}); print(name, 'best dev %.4f at %d, %.0f s' % (best[0], best[2], time.time() - t0), flush=True)
if os.environ.get('KEEP'): np.savez(f'{P}/{name}-net.npz', mu=mu, sd=sd, **{k: np.asarray(v) for k, v in best[1].items()})
