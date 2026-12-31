"""A judge that learned only from real people: does this melody belong to this text?   python3 fit.py learn <out.pkl> <minutes> <dev prefix> <train prefix,...>
  python3 fit.py ask <net.pkl> <table prefix,...> [name=melody.npy ...]      real, wrong, and r p h of the table are always asked. Mean score over the sentences; differences with their standard errors; share of pairs where the real one wins
It sees the inputs of the text and the four pitch values of each syllable (semitones round the middle of the reader, all readers with one width). Right: the melody of this sentence. Wrong: the melody of another sentence of the same number of syllables, same sex, another or the same reader.
TELL=<melody of the learning table .npy, or r, p, h>, TELLDEV=<of the other table>: then it learns to tell real melodies from these for the same texts (50 % = it can not)."""
import os, pickle, sys, time; from net import *; import optax; from train import Data, SIZES; from tables import UNIT
def fresh1(rng, n, h=64):
    w = fresh(rng, n + 8, h); w = {k: v for k, v in w.items() if k[:1] in 'abloWU'}; w['z'] = jnp.asarray(rng.normal(size=E) * .1, jnp.float32); w['zb'] = jnp.zeros(()); return w
def ask(w, x, y, o, on, key=None, p=0.): e = encode(w, jnp.concatenate([x, y * (o > 0), (o > 0) * 1.], -1), on, key, p); return (jnp.tanh(e) @ w['z'] * on).sum(1) / jnp.maximum(1, on.sum(1)) ** .5 + w['zb']
def partner(D, rng):
    """for each sentence another one with as many syllables, the same sex"""
    g = D.T.g; P = np.full(len(g), -1); K = {}
    for j in np.flatnonzero(D.size > 3): K.setdefault((D.size[j], g[j]), []).append(j)
    for v in K.values():
        if len(v) > 1: v = rng.permutation(v); P[v] = np.roll(v, 1)
    return P
def batch(D, j, P):
    n = D.size[j]; t = SIZES[np.searchsorted(SIZES, n.max())]; a = np.arange(t); i = np.where(a < n[:, None], D.first[j][:, None] + a, -1); k = np.where(a < n[:, None], D.first[P[j]][:, None] + a, -1); return i, k
def groups(D, J, rng, B):
    q = np.searchsorted(SIZES, D.size[J]); L = []
    for u in np.unique(q): k = rng.permutation(J[q == u]); c = max(4, B // SIZES[u]); L += [np.resize(k[a:a + c], c) for a in range(0, len(k), c)]
    return [L[i] for i in rng.permutation(len(L))]
if __name__ == '__main__':
    what = sys.argv[1]
    if what == 'learn':
        out, mins, V, D = sys.argv[2], float(sys.argv[3]), Data(sys.argv[4]), Data(*sys.argv[5].split(',')); rng = np.random.default_rng(0); key = jax.random.PRNGKey(0); w = fresh1(rng, D.x.shape[1]); o = optax.chain(optax.clip_by_global_norm(1.), optax.scale_by_adam(), optax.add_decayed_weights(.02, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t))); st = o.init(w); tell = os.environ.get('TELL'); z = lambda f, T: np.r_[T.same(T.today(f) if len(f) == 1 else np.load(f)) / UNIT, np.zeros((1, 4))].astype(np.float32); F, G = (z(tell, D.T), z(os.environ['TELLDEV'], V.T)) if tell else (None, None)
        def loss_(w, x, y, o, y2, o2, on, key): a, b = jax.random.split(key); s = ask(w, x, y, o, on, a, .2); r = ask(w, x, y2, o2, on, b, .2); return (jax.nn.softplus(-s) + jax.nn.softplus(r)).mean() / 2
        @jax.jit
        def step(w, e, st, a, key, lr): g = jax.grad(loss_)(w, *a, key); u, st = o.update(g, st, w); w = jax.tree.map(lambda p, v: p - lr * v, w, u); return w, jax.tree.map(lambda a, b: .99 * a + .01 * b, e, w), st
        qu = jax.jit(ask)
        def four(D, j, P, F): i, k = batch(D, j, P); x, y, m, on = D.at(i); on = np.asarray(on); return (x, y, m, F[i], m, on) if F is not None else (x, y, m * D.o[k], D.y[k], m * D.o[k], on)
        def right(w): 
            P = partner(V, np.random.default_rng(5)); J = np.flatnonzero((P >= 0) & (V.size > 3)); r = []; 
            for j in groups(V, J, np.random.default_rng(1), 4096): x, y, m, y2, m2, on = four(V, j, P, G); s, t = np.asarray(qu(w, x, y, m, on)), np.asarray(qu(w, x, y2, m2, on)); r.append([(s > t).mean(), ((s > 0).mean() + (t < 0).mean()) / 2])
            return np.mean(r, 0)
        t0 = time.time(); e = w; n = 0; done = 0; best = (0, w)
        while done < 1:
            P = partner(D, rng)
            for j in groups(D, np.flatnonzero((P >= 0) & (D.size > 3)), rng, 3000):
                key, q = jax.random.split(key); done = (time.time() - t0) / 60 / mins; w, e, st = step(w, e, st, four(D, j, P, F), q, 2e-3 * (.02 + .98 * .5 * (1 + np.cos(np.pi * min(1, done))))); n += 1
                if done >= 1: break
                if n % 1000 == 0: r = right(e); best = max(best, (r[0], e), key=lambda v: v[0]); print(f'step {n} {time.time() - t0:.0f} s: right pairs {100 * r[0]:.1f} %, single {100 * r[1]:.1f} %', flush=True)
        r = right(e); best = (r[0], e) if tell else max(best, (r[0], e), key=lambda v: v[0]); print(f'end {n}: right pairs {100 * r[0]:.1f} %, single {100 * r[1]:.1f} %'); pickle.dump({k: np.asarray(v) for k, v in best[1].items()}, open(out, 'wb'))
    else:
        w = {k: jnp.asarray(v) for k, v in pickle.load(open(sys.argv[2], 'rb')).items()}; D = Data(*sys.argv[3].split(',')); T = D.T; z = lambda y: np.r_[y / UNIT, np.zeros((1, 4))].astype(np.float32); Y = {} if T.ours is None or not T.ours.shape[1] else {k: z(T.same(T.today(k))) for k in 'rph'}; Y.update({a.split('=')[0]: z(T.same(np.load(a.split('=', 1)[1]))) for a in sys.argv[4:]}); P = partner(D, np.random.default_rng(5)); J = np.flatnonzero((P >= 0) & (D.size > 3)); qu = jax.jit(ask); S = {k: np.zeros(len(T.S)) for k in ['real', 'wrong', *Y]}
        for j in groups(D, J, np.random.default_rng(0), 4096):
            i, k = batch(D, j, P); x, y, m, on = D.at(i); m = m * D.o[k]; S['real'][j] = qu(w, x, y, m, on); S['wrong'][j] = qu(w, x, D.y[k], m, on)
            for n, v in Y.items(): S[n][j] = qu(w, x, v[i], m, on)
        for g in 'FM':
            q = J[T.g[J] == g]; print('women' if g == 'F' else 'men', len(q), 'sentences')
            for n, v in S.items(): d = v[q] - S['real'][q]; b = v[q] - (S['p'][q] if 'p' in S else 0); print(f'  {n:10s} score {v[q].mean():6.2f}; less real {d.mean():6.2f} ({d.std() / len(q) ** .5:.2f}); less present {b.mean():6.2f} ({b.std() / len(q) ** .5:.2f}); real wins {100 * (d < 0).mean():.0f} %; called real {100 * (v[q] > 0).mean():.0f} %')
