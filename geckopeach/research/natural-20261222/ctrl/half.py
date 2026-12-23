"""Half from the controller, half fitted to the test sentence: which half fails?   python3 half.py <run>/best.pkl <src|mouth> <out folder> <id,id,...> [steps]
src: the source is fitted, the mouth comes from the controller. mouth: the mouth is fitted, the source comes from the controller. The voice constants are those of the controller."""
import sys, pickle, json, os
from net import *
import optax, soundfile as sf
R = '/home/user/wt-diff-dl/'; ck, part, out, ids = sys.argv[1:5]; it = int(sys.argv[5]) if len(sys.argv) > 5 else 600; os.makedirs(out, exist_ok=True); c = M.Const(R + 'js/js.json'); D = pickle.load(open(R + 'ctrl/data.pkl', 'rb')); q = pickle.load(open(ck, 'rb')); SH = jax.tree.map(jnp.asarray, q['SH']); a = q['args']; T = 344; g = SH['g']; NO = SH['net']['ob'].shape[0]; free = np.arange(NO) < NM; free[27:] = True; free = jnp.asarray(free if part == 'mouth' else ~free, jnp.float32)
LV = [int(v) for v in os.environ.get("LEVELS", "1,4,16").split(",")]  # steps (in frames of 10 ms) of the fitted track; 4,16 = only movements over 40 ms
kw = dict(sm=tuple(int(v) for v in a['sm'].split(',')), resid=not a['noresid']); mk = [jnp.asarray(m) for m in masks(1, T)]; base = jax.jit(lambda i, l, p: net(SH['net'], i, l, p, **kw)[0]); up = lambda d: sum(S.up({'s%d' % s: d[str(s)]}, T) for s in LV)
def loss(d, r, x, gci, ok, k):
    raw = r + up(d) * free; y, X = fast(c, raw, g, gci, k); fl = melfloor(x, 1); return specloss(y, x, fl, mk, ok, T).mean() + smoothcost(X, 1, T)
opt = optax.chain(optax.clip_by_global_norm(5.), optax.adam(optax.join_schedules([optax.linear_schedule(.004, .04, 20), optax.cosine_decay_schedule(.04, max(it - 20, 1), .03)], [20]), b2=.98))
@jax.jit
def step(d, st, r, x, gci, ok, k): l, gr = jax.value_and_grad(loss)(d, r, x, gci, ok, k); f = jax.tree.reduce(lambda u, v: u & jnp.all(jnp.isfinite(v)), gr, True); gr = jax.tree.map(lambda v: jnp.where(f, v, 0), gr); u, st = opt.update(gr, st); return optax.apply_updates(d, u), st, l
ren = jax.jit(lambda d, r, gci: engine_any(c, r + up(d) * free, g, gci, jax.random.PRNGKey(99))[0])
for i in ids.split(','):
    s = D[i]; n = len(s['idx']); j = np.minimum(np.arange(T), n - 1); r = base(s['idx'][j][None], s['flt'][j][None], s['pr'][j][None]); x = np.zeros(T * 160, np.float32); x[:len(s['x'])] = s['x']; e = s['gci']; e = e[e > .001]; e = jnp.asarray(np.append(e, e[-1] + .008 * np.arange(1, 900 - len(e) + 1)), jnp.float32); ok = jnp.asarray((np.arange(T) < n - 2).astype(np.float32)); d = {str(z): jnp.zeros((T // z + 2, NO)) for z in (1, 4, 16)}; st = opt.init(d); key = jax.random.PRNGKey(0); l = np.nan
    for k_ in range(it): key, k = jax.random.split(key); d, st, l = step(d, st, r, jnp.asarray(x), e, ok, k)
    sf.write(f'{out}/{i}.wav', np.clip(np.asarray(ren(d, r, e))[:len(s['x'])], -1, 1), 16000); print(i, part, 'loss %.3f' % float(l), flush=True)
