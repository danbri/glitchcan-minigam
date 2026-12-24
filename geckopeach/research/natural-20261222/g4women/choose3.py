"""Lengths: first learned from the 302 readers of LibriTTS, then from the four speakers (form d of README.md).   python3 choose3.py [--folds 0,1,2] <spec> ...     spec: h,pre,ep,lr,p,wd   (pre = epochs on the readers, 0 = none; ep, lr, dropout p, decay: the second part)
With all six folds the predictions are kept as oof-four+<spec>-dur.pkl."""
from choose2 import *
import jax, jax.numpy as jnp, optax
def fit2(w, X, Y, W, ep, lr, p, wd, seed, B=256):
    """pros/train.py fit() from given weights"""
    B = min(B, len(X)); n = len(X) // B; T = n * ep; o = optax.chain(optax.clip_by_global_norm(2.), optax.adamw(optax.cosine_decay_schedule(lr, T, .02), weight_decay=wd, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t))); X, Y, W = (jnp.asarray(v, jnp.float32) for v in (X, Y, W)); w = jax.tree.map(jnp.asarray, w)
    def loss(w, x, y, m, k): return jnp.sum(optax.losses.huber_loss(TR.fwd(w, x, k, p), y, delta=1.) * m) / m.sum()
    @jax.jit
    def epoch(w, st, key):
        k0, k1 = jax.random.split(key); ix = jax.random.permutation(k0, X.shape[0])[:n * B].reshape(n, B)
        def f(c, i): w, st, k = c; k, q = jax.random.split(k); g = jax.grad(loss)(w, X[i], Y[i], W[i], q); u, st = o.update(g, st, w); return (optax.apply_updates(w, u), st, k), 0.
        (w, st, _), _ = jax.lax.scan(f, (w, st, k1), ix); return w, st
    st = o.init(w); key = jax.random.PRNGKey(seed)
    for _ in range(ep): key, k = jax.random.split(key); w, st = epoch(w, st, k)
    return jax.tree.map(np.asarray, w)
def pre(h, ep, seed=0):
    p = f'{S}/pre-h{h}e{ep}s{seed}.pkl'
    if not os.path.exists(p): X, Y = libri(); w = TR.init(np.random.default_rng(seed), X.shape[1], h, 1); w['ob'] = jnp.asarray(Y.mean(0), jnp.float32); pickle.dump(fit2(w, X, Y, np.ones_like(Y), ep, .005, .1, .02, seed, 512) if ep else jax.tree.map(np.asarray, w), open(p, 'wb'))
    return pickle.load(open(p, 'rb'))
if __name__ == '__main__':
    A = sys.argv[1:]; folds = range(6)
    if A[0] == '--folds': folds = [int(v) for v in A[1].split(',')]; A = A[2:]
    Q = {k: Spk(k) for k in SPK}; X, D = four(Q); Y, g, sp = D['Y'], D['g'], D['sp']; one = np.ones_like(Y); base = cached('four+-dur', None); m0 = np.isin(g, list(folds)); rm = lambda q: ' '.join('%s %.4f' % (s, .5 * np.sqrt(((Y - q)[m0 & (sp == s)] ** 2).mean())) for s in SPK) + '  all %.4f' % (.5 * np.sqrt(((Y - q)[m0] ** 2).mean())); print('four+ (c)', rm(base), flush=True)
    for a in A:
        h, pe, ep, lr, p, wd = (float(v) for v in a.split(',')); h, pe, ep = int(h), int(pe), int(ep); t = time.time(); w0 = pre(h, pe); q = np.zeros_like(Y)
        for k in folds: m = g == k; q[m] = np.asarray(TR.fwd(fit2(w0, X[~m], Y[~m], one[~m], ep, lr, p, wd, 10 * k), X[m]))
        print(a, rm(q), '%.0f s' % (time.time() - t), flush=True)
        if len(folds) == 6: pickle.dump(q, open(f'{S}/oof-four+{a}-dur.pkl', 'wb'))
