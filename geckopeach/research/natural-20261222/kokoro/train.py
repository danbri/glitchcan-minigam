"""The rhythm of Kokoro in the small networks of src/prosody.js (same features, same form: tanh h, tanh h with a bypass, linear + a straight line from the input).
  python3 train.py <prefix of feats.mjs> <out.json> [--h 96] [--ep 24] [--n sentences] [--only dur,f0]    prints the error on the held-out texts (id h...), writes a file for `new Prosody(...)`"""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
import argparse, json, sys, time, numpy as np, jax, jax.numpy as jnp, optax
H = os.path.dirname(os.path.abspath(__file__)); G = H + '/../../../'
from importlib.util import spec_from_file_location as sp, module_from_spec as mo
q = sp('ptrain', H + '/../pros/train.py'); PT = mo(q); q.loader.exec_module(PT)
a = argparse.ArgumentParser(); a.add_argument('pre'); a.add_argument('out'); a.add_argument('--h', type=int, default=96); a.add_argument('--ep', type=int, default=24); a.add_argument('--n', type=int, default=10 ** 9); a.add_argument('--only', default='dur,f0,level,pause,plen'); a.add_argument('--drop', type=float, default=.05); a = a.parse_args()
M = json.load(open(a.pre + '.json')); held = np.array([i[0] == 'h' for i in M['ids']]); order = np.cumsum(~held); use = ~held & (order <= a.n)
def table(k):
    n, m = M['n'][k]; X = np.memmap(f'{a.pre}.{k}', np.float32, 'r').reshape(-1, n + m + 1); s = X[:, -1].astype(int); return X, s, n
def fit(X, Y, W, h, ep, wd=.01, p=.05, lr=.004, kind='mse', B=1024, seed=0):
    rng = np.random.default_rng(seed); w = PT.init(rng, X.shape[1], h, Y.shape[1]); w['ob'] = jnp.asarray((Y * W).sum(0) / W.sum(0) if kind == 'mse' else np.zeros(Y.shape[1]), jnp.float32); B = min(B, len(X)); T = ep * (len(X) // B); o = optax.chain(optax.clip_by_global_norm(2.), optax.adamw(optax.cosine_decay_schedule(lr, T, .02), weight_decay=wd, mask=lambda t: jax.tree.map(lambda v: v.ndim > 1, t))); st = o.init(w)
    def loss(w, x, y, m, k): f = PT.fwd(w, x, k, p); return (jnp.sum(optax.losses.huber_loss(f, y, delta=1.) * m) if kind == 'mse' else jnp.sum(optax.sigmoid_binary_cross_entropy(f, y) * m)) / m.sum()
    @jax.jit
    def step(w, st, x, y, m, k): g = jax.grad(loss)(w, x, y, m, k); u, st = o.update(g, st, w); return optax.apply_updates(w, u), st
    key = jax.random.PRNGKey(seed)
    for _ in range(ep):
        ix = rng.permutation(len(X))
        for j in range(0, len(X) - B + 1, B): key, k = jax.random.split(key); i = ix[j:j + B]; w, st = step(w, st, X[i].astype(np.float32), Y[i], W[i], k)
    return jax.tree.map(np.asarray, w)
nets = {}; t = time.process_time(); note = {}
for k in a.only.split(','):
    X, s, n = table(k); tr, te = use[s], held[s]; m = M['n'][k][1]; tr = np.where(tr)[0]; te = np.where(te)[0]; A, E = np.asarray(X[tr, :n], np.float16), np.asarray(X[te, :n], np.float32)
    if k == 'f0': Y, W, Ye, We = X[tr, n:n + 4], X[tr, n + 4:n + 8] + 1e-3, X[te, n:n + 4], X[te, n + 4:n + 8]
    else: Y, Ye = X[tr, n:n + m], X[te, n:n + m]; W, We = np.ones_like(Y), np.ones_like(Ye)
    hp = dict(h=a.h if k in ('dur', 'f0') else a.h // 2 if k == 'level' else 16, ep=a.ep, p=a.drop, kind='bce' if k == 'pause' else 'mse'); w = fit(A, np.array(Y), np.array(W), **hp); nets[k] = PT.pack([w]); f = PT.run(nets[k], E)
    if k == 'pause': pr = 1 / (1 + np.exp(-f)); note[k] = 'said %d, true %d, both %d' % ((pr > .5).sum(), Ye.sum(), ((pr > .5) & (Ye > 0)).sum())
    else: b = (Ye * We).sum(0) / We.sum(0); note[k] = 'R2 %.3f, RMS %.3f %s' % (1 - ((Ye - f) ** 2 * We).sum() / ((Ye - b) ** 2 * We).sum(), np.sqrt(((Ye - f) ** 2 * We).sum() / We.sum()) * dict(dur=.5, f0=3, level=4, plen=1)[k], dict(dur='(ln)', f0='semitones', level='dB', plen='(ln)')[k])
    print(k, 'rows', A.shape, note[k], 'values', sum(v.size for v in w.values()), '%.0f s of processor' % (time.process_time() - t), flush=True)
if len(nets) == 5:
    O = json.load(open(G + 'data/prosody-man.json')); one = dict(len=[1], s=[1e-9] * 5, r=PT.b64(np.zeros(5)), g=PT.b64(np.zeros(2)))
    # The register: the mean of Kokoro's pitch values is moved to that of the man, so rate and pitch of a voice mean the same as before.
    X, s, n = table('f0'); X = X[use[s]]; k_mean = float((X[:, n:n + 4] * X[:, n + 4:n + 8]).sum() / X[:, n + 4:n + 8].sum()); q = O['f0']; Z = X[:4000, :n]; m_mean = float(PT.run(q, Z).mean())
    for w in nets['f0']: w['ob'] = [float('%.5g' % (v + m_mean - k_mean)) for v in w['ob']]
    out = dict(about='Rhythm (lengths, pauses, pitch, level) learned from the inside values of Kokoro-82M (Apache-2.0), voice am_michael, on sentences of Common Voice (CC0). Made by research/natural-20261222/kokoro/train.py; read by src/prosody.js. TRIAL, not on the page.', **{k: nets[k] for k in ('dur', 'f0', 'pause', 'plen', 'level')}, plenSd=0, bank=one, irr=O['irr'], choice=dict(pause=0., noise=0., jump=0., step=0., spread=[0, 0, 0], gain=1., dips=1), dips=O['dips'], melody={**O['melody'], 'kinds': {}}, register=dict(kokoro=round(3 * k_mean, 2), man=round(3 * m_mean, 2)))
    json.dump(out, open(a.out, 'w'), separators=(',', ':')); print(os.path.getsize(a.out), 'bytes; networks alone', len(json.dumps(nets)))
