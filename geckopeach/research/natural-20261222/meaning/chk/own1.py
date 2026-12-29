"""Step 1 again with another network, another fold split and controls of the same size (README.md, rule B).
  python3 own1.py dur|f0 <out.pkl> [form ...]      forms: a a+ p p+ q w o (+ = 192 hidden values)"""
import sys, os, re, pickle, time; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../g4women')
from four import SPK, Spk, rows, S, json, np
import jax, jax.numpy as jnp, optax
W, OUT = sys.argv[1:3]; FORMS = sys.argv[3:] or ['a', 'p', 'q', 'w', 'a+', 'o']; Q = {k: Spk(k) for k in SPK}; D = rows([Q[k] for k in SPK], [Q[k].train for k in SPK], list(SPK)); BERT = pickle.load(open('/home/user/wt-diff-dl/meaning/words.pkl', 'rb'))
X, Y, G = (D['X'], D['Y'], np.ones((len(D['Y']), 1))) if W == 'dur' else (D['Xf'], D['Yf'], D['Wf']); unit = 'ph' if W == 'dur' else 'syl'; scale = .5 if W == 'dur' else 3.
row = [(i[4:], q['w'], n, k) for k in SPK for i in Q[k].train for n, q in enumerate(Q[k].F[i][unit])]; assert len(row) == len(X)
ids = sorted({r[0] for r in row}); perm = np.random.default_rng(20261224).permutation(len(ids)); fold = {ids[j]: n % 5 for n, j in enumerate(perm)}; F = np.array([fold[r[0]] for r in row])
start = {}; n = 0
for i in ids: start[i] = n; n += len(BERT[i]['w'])
word = np.array([start[r[0]] + r[1] for r in row]); wf = np.concatenate([[fold[i]] * len(BERT[i]['w']) for i in ids]); V = np.concatenate([BERT[i]['v'].reshape(len(BERT[i]['w']), -1) for i in ids]).astype(np.float64); types = [w.lower() for i in ids for w in BERT[i]['w']]
r = np.random.default_rng(5); mix = r.permutation(len(V)); T = {t: r.normal(size=32) for t in sorted(set(types))}; RND = np.array([T[t] for t in types])
def pca(V, tr): m, s = V[tr].mean(0), V[tr].std(0); Z = (V - m) / s; l, U = np.linalg.eigh(Z[tr].T @ Z[tr] / tr.sum()); return Z @ U[:, ::-1][:, :32] / np.sqrt(l[::-1][:32])
def fit(X, Y, G, h, seed, ep=36, B=512):
    """one relu layer after a relu layer, a straight part, dropout, Adam; squared error"""
    r = np.random.default_rng(seed); n, m = X.shape[1], Y.shape[1]; a = lambda i, o: jnp.asarray(r.normal(size=(i, o)) * (2 / i) ** .5, jnp.float32); w = dict(a=a(n, h), b=jnp.zeros(h), c=a(h, h), d=jnp.zeros(h), e=jnp.zeros((h, m)), l=jnp.zeros((n, m)), g=jnp.asarray((Y * G).sum(0) / G.sum(0) if G.shape[1] == m else Y.mean(0), jnp.float32)); N = len(X) // B; o = optax.adamw(optax.cosine_decay_schedule(.002, N * ep, .02), weight_decay=.1); X, Y, G = (jnp.asarray(v, jnp.float32) for v in (X, Y, G))
    def loss(w, i, k): k = jax.random.split(k, 3); dr = lambda v, k, p: v * jax.random.bernoulli(k, 1 - p, v.shape) / (1 - p); return (jnp.square(run(w, X[i], dr, k) - Y[i]) * G[i]).sum() / G[i].sum()
    @jax.jit
    def epoch(w, st, k):
        k, q = jax.random.split(k)
        def f(c, i): w, st, k = c; k, q = jax.random.split(k); u, st = o.update(jax.grad(loss)(w, i, q), st, w); return (optax.apply_updates(w, u), st, k), 0.
        return jax.lax.scan(f, (w, st, k), jax.random.permutation(q, len(X))[:N * B].reshape(N, B))[0]
    st = o.init(w); k = jax.random.PRNGKey(seed)
    for _ in range(ep): w, st, k = epoch(w, st, k)
    return w
def run(w, x, dr=None, k=(0, 0, 0)):
    d = dr or (lambda v, k, p: v); y = d(jax.nn.relu(x @ w['a'] + w['b']), k[0], .3); y = d(jax.nn.relu(y @ w['c'] + w['d']), k[1], .3); return y @ w['e'] + d(x, k[2], .1) @ w['l'] + w['g']
P = pickle.load(open(OUT, 'rb')) if os.path.exists(OUT) else {}
for f in FORMS:
    if f in P: continue
    t = time.time(); o = np.zeros((2, *Y.shape))
    if f == 'o':
        e = np.where(G > .5, Y - P['a'].mean(0), np.nan); at = {}; size = {(k, i[4:]): len(Q[k].F[i][unit]) for k in SPK for i in Q[k].train}
        for j, (i, _, p, k) in enumerate(row): at.setdefault((i, p, size[k, i]), []).append(j)
        E = np.zeros_like(Y)
        for js in at.values():
            for j in js: b = [x for x in js if x != j]; v = e[b]; c = np.isfinite(v).sum(0) if b else 0; E[j] = np.nan_to_num(np.nansum(v, 0) / np.maximum(c, 1)) if b else 0
    for k in range(5):
        m = F != k; Z = [X]
        if f in ('p', 'q', 'p+'): Z.append(pca(V[mix] if f == 'q' else V, wf != k)[word])
        if f == 'w': Z.append(RND[word])
        if f == 'o': Z.append(E)
        Z = np.concatenate(Z, 1).astype(np.float32)
        for s in range(2): o[s, ~m] = np.asarray(run(fit(Z[m], Y[m], G[m], 192 if '+' in f else 96, 100 * s + k), jnp.asarray(Z[~m])))
    P[f] = o; pickle.dump(P, open(OUT, 'wb')); print('%-2s %d inputs, %.0f s' % (f, Z.shape[1], time.time() - t), flush=True)
txt = np.array([r[0] for r in row]); u, at = np.unique(txt, return_inverse=True); sq = lambda q: np.bincount(at, ((Y - q) ** 2 * G).sum(1)) * scale ** 2; n = np.bincount(at, (G * np.ones_like(Y)).sum(1)); BO = np.random.default_rng(1).integers(0, len(u), (2000, len(u)))
rms = lambda a, b=slice(None): np.sqrt(a[b].sum(-1) / n[b].sum(-1)); base = {f: sq(P[f].mean(0)) for f in P}
print(W, len(X), 'rows', len(u), 'texts; RMS of the mean of two trainings; change in % against a, +- SE (2000 draws of texts); each training alone')
for f in P:
    d = 100 * (rms(base[f], BO) / rms(base['a'], BO) - 1); print('%-2s %.4f  %+.2f +- %.2f   (%s)' % (f, rms(base[f]), 100 * (rms(base[f]) / rms(base['a']) - 1), d.std(), ' '.join('%+.2f' % (100 * (rms(sq(P[f][s])) / rms(sq(P['a'][s])) - 1)) for s in (0, 1))))
if 'p' in P:
    for f in ('a+', 'q', 'w', 'p+'):
        if f in P: d = 100 * (rms(base['p'], BO) / rms(base[f], BO) - 1); print('p against %-2s %+.2f +- %.2f' % (f, 100 * (rms(base['p']) / rms(base[f]) - 1), d.std()))
    if 'p+' in P: d = 100 * (rms(base['p+'], BO) / rms(base['a+'], BO) - 1); print('p+ against a+ %+.2f +- %.2f' % (100 * (rms(base['p+']) / rms(base['a+']) - 1), d.std()))
    for k in SPK: m = D['sp' if W == 'dur' else 'spf'] == k; e = lambda f: (((Y - P[f].mean(0)) ** 2 * G)[m]).sum(); print(k, 'p against a %+.1f %%' % (100 * (np.sqrt(e('p') / e('a')) - 1)))
