"""Train the three small networks (pause, length, pitch) and make the bank of real deviations.   python3 train.py [--cv] <out.pkl>     (in the scratch folder)
T20 and V are not in the training. The deviations of the bank come from networks that did not see the sentence (8 folds), so they are not too small."""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
import base64, sys, json, pickle, argparse, time, numpy as np, jax, jax.numpy as jnp, optax
def init(rng, n, h, m): return dict(a=jnp.asarray(rng.normal(size=(n, h)) / n ** .5, jnp.float32), ab=jnp.zeros(h), b=jnp.asarray(rng.normal(size=(h, h)) / h ** .5, jnp.float32), bb=jnp.zeros(h), o=jnp.zeros((h, m)), l=jnp.zeros((n, m)), ob=jnp.zeros(m))
def fwd(w, x, key=None, p=0.):
    d = lambda v, k, q: v if key is None else v * jax.random.bernoulli(k, 1 - q, v.shape) / (1 - q)
    k = jax.random.split(key, 3) if key is not None else [None] * 3; x = d(x, k[0], p / 3); h = d(jnp.tanh(x @ w['a'] + w['ab']), k[1], p); h = d(h + jnp.tanh(h @ w['b'] + w['bb']), k[2], p); return h @ w['o'] + x @ w['l'] + w['ob']
def fit(X, Y, W, h, ep, wd, p, seed, lr=.003, kind='mse', B=256):
    """Huber loss (or logistic), Adam with weight decay, cosine rate"""
    rng = np.random.default_rng(seed); w = init(rng, X.shape[1], h, Y.shape[1]); w['ob'] = jnp.asarray((Y * W).sum(0) / W.sum(0) if kind == 'mse' else np.zeros(Y.shape[1]), jnp.float32); B = min(B, len(X)); n = len(X) // B; T = n * ep; o = optax.chain(optax.clip_by_global_norm(2.), optax.adamw(optax.cosine_decay_schedule(lr, T, .02), weight_decay=wd, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t))); X, Y, W = (jnp.asarray(v, jnp.float32) for v in (X, Y, W))
    def loss(w, x, y, m, k): f = fwd(w, x, k, p); return (jnp.sum(optax.losses.huber_loss(f, y, delta=1.) * m) if kind == 'mse' else jnp.sum(optax.sigmoid_binary_cross_entropy(f, y) * m)) / m.sum()
    @jax.jit
    def epoch(w, st, key):
        k0, k1 = jax.random.split(key); ix = jax.random.permutation(k0, X.shape[0])[:n * B].reshape(n, B)
        def f(c, i): w, st, k = c; k, q = jax.random.split(k); g = jax.grad(loss)(w, X[i], Y[i], W[i], q); u, st = o.update(g, st, w); return (optax.apply_updates(w, u), st, k), 0.
        (w, st, _), _ = jax.lax.scan(f, (w, st, k1), ix); return w, st
    st = o.init(w); key = jax.random.PRNGKey(seed)
    for _ in range(ep): key, k = jax.random.split(key); w, st = epoch(w, st, k)
    return jax.tree.map(np.asarray, w)
def load():
    F = json.load(open('feats.json')); P = pickle.load(open('targets.pkl', 'rb')); te = open('../t20.txt').read().split(); va = open('v20.txt').read().split(); I = [i for i in F if i not in te and i not in va]; return F, P, I, va
PL = 3 * 14  # columns of the pitch features that hold the lengths
def syldur(f, t): return np.array([t[s['ph'][-1], 1] - t[s['ph'][0], 0] for s in f['syl']])
def f0x(f, t): X = np.array(f['f0'], np.float32); L = np.log(np.maximum(.03, syldur(f, t)) / .18); X[:, PL] = L; X[1:, PL + 1] = L[:-1]; X[:-1, PL + 2] = L[1:]; return X
def tables(F, P, I):
    """rows of the three problems with the sentence number of each row; targets on a scale of about 1"""
    D = dict(dur=([], [], [], []), f0=([], [], [], []), pause=([], [], [], []), plen=([], [], [], []))
    for n, i in enumerate(I):
        f, p = F[i], P[i]; t = p['t']; y = np.log(np.maximum(t[:, 1] - t[:, 0], .01) / .08) / .5
        for k, x, y, w in (('dur', np.array(f['dur'], np.float32), y[:, None], np.ones((len(t), 1))), ('f0', f0x(f, t), p['y'] / 3, p['ok'] + 1e-3), ('pause', np.array(f['pause'], np.float32), (p['pause'][:-1] > 0)[:, None] * 1., np.ones((len(p['pause']) - 1, 1)))): D[k][0].append(x); D[k][1].append(y); D[k][2].append(w); D[k][3].append(np.full(len(x), n))
        j = np.where(p['pause'][:-1] > 0)[0]
        if len(j): D['plen'][0].append(np.array(f['pause'], np.float32)[j]); D['plen'][1].append(np.log(p['pause'][j] / .1)[:, None]); D['plen'][2].append(np.ones((len(j), 1))); D['plen'][3].append(np.full(len(j), n))
    return {k: [np.concatenate(v) for v in d] for k, d in D.items()}
HP = dict(dur=dict(h=48, ep=40, wd=.05, p=.2, lr=.008), f0=dict(h=32, ep=80, wd=.05, p=.3), pause=dict(h=16, ep=40, wd=1., p=.5, kind='bce'), plen=dict(h=8, ep=60, wd=.3, p=.3))
def oof(T, hp, folds=8, seeds=1):
    X, Y, W, G = T; o = np.zeros_like(Y, dtype=float)
    for k in range(folds):
        m = G % folds == k
        for s in range(seeds): o[m] += np.asarray(fwd(fit(X[~m], Y[~m], W[~m], seed=10 * k + s, **hp), X[m])) / seeds
    return o
def report(k, T, q):
    X, Y, W, G = T
    if k == 'pause':
        pr = 1 / (1 + np.exp(-q)); ll = -np.mean(np.log(np.where(Y > 0, pr, 1 - pr))); b = Y.mean(); return 'log loss %.4f (constant %.4f)  at 0.5: said %d, true %d, both %d' % (ll, -(b * np.log(b) + (1 - b) * np.log(1 - b)), (pr > .5).sum(), Y.sum(), ((pr > .5) & (Y > 0)).sum())
    m = (Y * W).sum(0) / W.sum(0); return 'R2 %s  RMS %.3f' % (np.round(1 - ((Y - q) ** 2 * W).sum(0) / ((Y - m) ** 2 * W).sum(0), 3), np.sqrt(((Y - q) ** 2 * W).sum() / W.sum()))
def b64(a): return base64.b64encode(np.asarray(a, np.int8).tobytes()).decode()
def quant(w): s = np.maximum(np.abs(w).max(0), 1e-6) / 127; return dict(n=w.shape[0], m=w.shape[1], s=[float('%.5g' % v) for v in s], d=b64(np.round(w / s)))
def unquant(q): return (np.frombuffer(base64.b64decode(q['d']), np.int8).reshape(q['n'], q['m']) * np.array(q['s'])).astype(np.float32)
BITS = [1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1]
def packsig(G): v = (G * (1 << np.cumsum([0] + BITS[:-1]))).sum(1); return np.stack([v & 127, v >> 7], 1)
def pack(nets): return [{k: quant(w[k]) if w[k].ndim == 2 else [float('%.5g' % v) for v in w[k]] for k in w} for w in nets]
def run(q, x): return np.mean([np.asarray(fwd({k: jnp.asarray(unquant(v) if isinstance(v, dict) else v, jnp.float32) for k, v in w.items()}, jnp.asarray(x, jnp.float32))) for w in q], 0)
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('--cv', action='store_true'); a.add_argument('--lengths', action='store_true', help='also keep the deviations of the lengths in the bank'); a = a.parse_args(); a_out = a.out; keep_len = a.lengths; F, P, I, va = load(); T = tables(F, P, I); print({k: v[0].shape for k, v in T.items()}, flush=True)
    if a.cv:
        from itertools import product
        for k, g in dict(dur=[dict(h=h, ep=e, wd=w, p=p) for h, e, w, p in ((32, 20, .05, .3), (48, 40, .05, .3), (64, 40, .3, .4), (32, 40, 1., .3), (64, 20, 1., .5))], f0=[dict(h=h, ep=e, wd=w, p=p) for h, e, w, p in ((24, 20, .1, .3), (32, 40, .1, .3), (32, 40, 1., .5), (24, 20, 1., .5), (16, 60, 3., .5))], pause=[dict(h=h, ep=e, wd=w, p=p, kind='bce') for h, e, w, p in ((16, 20, .1, .3), (16, 40, 1., .5), (8, 20, 3., .5))], plen=[dict(h=8, ep=e, wd=w, p=p) for e, w, p in ((60, .3, .3), (100, 3., .5), (30, 1., .5))]).items():
            for hp in g: t = time.time(); print(k, hp, report(k, T[k], oof(T[k], hp, 5)), '%.0f s' % (time.time() - t), flush=True)
        sys.exit()
    Q = {k: oof(T[k], HP[k]) for k in ('dur', 'f0')}; [print(k, report(k, T[k], Q[k]), flush=True) for k in Q]; pickle.dump(Q, open('oof.pkl', 'wb'))
    nets = {k: pack([fit(*T[k][:3], seed=100 + s, **HP[k]) for s in range(2 if k in ('dur', 'f0') else 3)]) for k in HP}; print('trained', flush=True)
    # the bank: for each real syllable the mean deviation of the length before, in and after the vowel, and of the four pitch values
    R = []; ed = (T['dur'][1] - Q['dur'])[:, 0]; ef = T['f0'][1] - Q['f0']; a = b = 0; S = json.load(open('sig.json')); G = []; L = []
    for i in I:
        f = F[i]; role = np.array([p['role'] for p in f['ph']]); e = ed[a:a + len(role)]; a += len(role); n = len(f['syl']); L.append(n); G += S[i]
        for k, s in enumerate(f['syl']): j = np.array(s['ph']); R.append([e[j[role[j] == r]].mean() if (role[j] == r).any() else 0. for r in range(3)] + list(ef[b + k]))
        b += n
    R = np.clip(np.array(R), [-2.5] * 3 + [-2.2] * 4, [2.5] * 3 + [2.2] * 4)[:, 0 if keep_len else 3:]; G = np.array(G); s = np.abs(R).max(0) / 127; print('bank', R.shape, G.shape, 'sd', R.std(0).round(3), 'mean', R.mean(0).round(3))
    q = T['plen']; pl = float((q[1][:, 0] - oof(q, HP['plen'])[:, 0]).std())
    out = dict(about='Timing and pitch of one man (CMU ARCTIC bdl, free licence, Carnegie Mellon University). Made by research/natural-20261222/pros/train.py; read by src/prosody.js.', **nets, plenSd=round(pl, 4), bank=dict(len=L, s=[float('%.5g' % v) for v in s], r=b64(np.round(R / s)), g=b64(packsig(G))), irr=json.load(open('irr.json')), choice=dict(pause=-.4, noise=3., jump=3., step=1.5, spread=[0, .6], gain=1.42))
    json.dump(out, open(a_out, 'w'), separators=(',', ':')); print(os.path.getsize(a_out), 'bytes')
    i = I[0]; json.dump({k: dict(x=T[k][0][:12].tolist(), y=run(nets[k], T[k][0][:12]).tolist()) for k in nets}, open(a_out.replace('.json', '-test.json'), 'w'))
