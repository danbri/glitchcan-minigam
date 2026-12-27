"""Why asp, hf, fr and place do not move.   python3 dead.py <net.pkl> ...
1. raw values, slope of the sigmoid and gradients of the training loss (training crops, no dropout). 2. the loss when one output is set to a constant for all steps (does the loss want the noise?)."""
import os, sys, pickle, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../ctrl')
from net import *
from ctrl import split
W = '/home/user/wt-diff-dl/'; c = M.Const(W + 'js/js.json'); D = pickle.load(open(W + 'ctrl/data.pkl', 'rb')); U = json.load(open(W + 'ctrl/usable.json')); tr, va, te = split(D, U, 400); B, K = 4, 120; mk = [jnp.asarray(m) for m in masks(B, K)]; b = bounds()
Q = ['asp', 'hf', 'fr', 'fout', 'place', 'fc', 'pk', 'lat', 'velum', 'lipAp', 'Rd']; J = [OUT.index(k) for k in Q]
def L(raw, g, bt, key): y, X = fast(c, raw, g, bt['gci'], key); fl = melfloor(bt['x'], B); return specloss_(lms(bt['x'], fl), lms(y, fl), mk, bt['ok'], K).mean()
gr = jax.jit(jax.value_and_grad(L)); lo = jax.jit(L)
for p in sys.argv[1:]:
    q = pickle.load(open(p, 'rb')); SH = jax.tree.map(jnp.asarray, q['SH']); a = q['args']; Bt = Batch(D, tr, B, K, np.random.default_rng(3)); R, G, l0 = [], [], []; bs = [Bt.next() for _ in range(6)]
    f = jax.jit(lambda i, l, p: net(SH['net'], i, l, p, sm=tuple(int(v) for v in a['sm'].split(',')))[:, MG:-MG].reshape(B * K, -1)); raws = [f(z['idx'], z['flt'], z['pr']) for z in bs]
    for n, (z, r) in enumerate(zip(bs, raws)): l, g_ = gr(r, SH['g'], z, jax.random.PRNGKey(n)); l0.append(float(l)); R.append(np.asarray(r)); G.append(np.asarray(g_))
    R, G = np.concatenate(R), np.concatenate(G); s = 1 / (1 + np.exp(-R)); sl = s * (1 - s); print(p, 'step', q['step'], 'loss %.3f' % np.mean(l0), '\n%-6s %8s %8s %8s %9s %10s %12s %12s' % ('', 'raw p5', 'median', 'p95', 'value', 'slope', '|dL/draw|', '|dL/dvalue|x range'))
    for k, j in zip(Q, J): m = np.abs(G[:, j]).mean() * 1e6; print('%-6s %8.1f %8.1f %8.1f %9.2f %10.1e %12.4f %12.2f' % (k, *np.percentile(R[:, j], [5, 50, 95]), b[k][0] + (b[k][1] - b[k][0]) * np.median(s[:, j]), sl[:, j].mean(), m, np.abs(G[:, j] / np.maximum(sl[:, j], 1e-12)).mean() * 1e6))
    if '--sweep' in os.environ.get('OPT', ''):
        for k in ('asp', 'hf', 'fr'):
            j = OUT.index(k); v = [-9, -7, -6, -5, -4, -3, -2]; d = [np.mean([float(lo(r.at[:, j].set(float(S.inv(x, *b[k][:2])) if x > -9 else -20.), SH['g'], z, jax.random.PRNGKey(n))) - l0[n] for n, (z, r) in enumerate(zip(bs, raws))]) for x in v]; print('loss change with', k, 'set to a constant:', ' '.join('%d:%+.3f' % q for q in zip(v, d)))
