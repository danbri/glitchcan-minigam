"""../ladder2/fitrec.py for a speaker that is not in the training: all controls of the engine fitted to a recording, with gradients.
  python3 fitnew.py <out folder> <id,id,...> --code <code> --tube <sections> --mix bdl:1 [--steps 400] --const --times
Different from fitrec.py: the data of engprep.py (or --code rms: the data of ../speakers), the tube of the page with this number of sections, and the start = the network of man 3 (../g4four/nets/h1t.pkl) as the given mix, which has never heard this speaker.
Old text: python3 fitrec.py <out folder> <id,id,...> [--steps 600] [--spec 1] [--hub 5.7] [--band .23] [--const] [--times] [--smc .15]
Start: the network at the recorded phone times and pulses. Fitted: the 29 tracks of the network, each as a sum of corrections with steps of 10, 40 and 160 ms.
--const: also the constants of the voice (pulse shapes, filters of the noises, equaliser), for each sentence its own. --times: also each closure of the folds, +- 0.5 ms.
Loss: spectral distance (--spec), distance in HuBERT layer 7 (--hub), regular and irregular part of the voiced sound (--band), cost of fast movements. No judge is in the loss.
Writes <id>.npz (raw tracks, pulses), <id>.pkl (network file with the constants, for tools/export-net.py) and <id>.wav (sound of the training copy, 16 kHz)."""
import argparse, json, os, pickle, sys, time
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../signal', H + '/../g4man']
sys.path[:0] = [H + '/../r3net', H + '/../speakers']
from net3 import *
from mnet import fold, tube
from hubloss import Hub
from bandloss import bandloss
import optax, soundfile as sf
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('ids'); ap.add_argument('--steps', type=int, default=600); ap.add_argument('--spec', type=float, default=1.); ap.add_argument('--hub', type=float, default=5.7); ap.add_argument('--band', type=float, default=.23); ap.add_argument('--const', action='store_true'); ap.add_argument('--times', action='store_true'); ap.add_argument('--smc', type=float, default=.15); ap.add_argument('--lr', type=float, default=.03); ap.add_argument('--levels', default='1,4,16'); ap.add_argument('--start', default=H + '/../g4four/nets/h1t.pkl'); ap.add_argument('--code'); ap.add_argument('--tube', type=int, default=45); ap.add_argument('--mix', default='bdl:1'); a = ap.parse_args()
S0 = '/home/user/wt-diff-dl/signal/'; os.makedirs(a.out, exist_ok=True); c = tube(a.tube); q = pickle.load(open(a.start, 'rb')); mx_ = dict((k, float(v)) for k, v in (z.split(':') for z in a.mix.split(','))); SH = fold(jax.tree.map(jnp.asarray, q['SH']), [mx_.get(k, 0.) for k in q['spk']])
if a.code == 'rms':
    from mdata import mdata; D = mdata(['rms'])[0]
else: D = pickle.load(open(f'/home/user/wt-diff-dl/teacher/eng/{a.code}/data.pkl', 'rb'))
assert D; LV = [int(v) for v in a.levels.split(',')]
base = jax.jit(lambda i, l, p: net(SH['net'], i, l, p)[0])
for i in a.ids.split(','):
    d = D[i]; n = len(d['idx']); T = 8 * ((n + 8) // 8); j = np.minimum(np.arange(T), n - 1); r0 = base(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None]); x = np.zeros(T * 160, np.float32); m = min(len(d['x']), len(x)); x[:m] = d['x'][:m]; x = jnp.asarray(x)
    keep = d['gci'] > .001; g = d['gci'][keep]; NG = len(g); bt = BatchR({i: d}, [i], 1, 120, np.random.default_rng(0)); bt.crop(i, 0); pm = d['pm'][keep].copy(); pm[:2] = False; pm[-4:] = False; pm = jnp.asarray(np.r_[pm, np.zeros(60)], jnp.float32); g = jnp.asarray(np.append(g, g[-1] + .008 * np.arange(1, 61)), jnp.float32); vo = jnp.asarray(np.r_[d['vo'][keep] > 0, np.zeros(60)], jnp.float32)
    ok = jnp.asarray((np.arange(T) < n - 2).astype(np.float32)); mk = [jnp.asarray(v) for v in masks(1, T)]; rel = relpad([[p, r, 1e3, v, h, stopof(d, p)] for p, r, v, h in d['rel']]); fl = melfloor(x, 1); mx = lms(x, fl)
    if a.hub: HB = Hub(S0 + 'hubert/pytorch_model.bin', S0 + 'stats.npz', [7], 1, T); HP = HB.P; w = jnp.repeat(ok, 160); FX = HB.feats(HP, (x * w)[None])
    P = dict(t={str(s): jnp.zeros((T // s + 2, 29)) for s in LV}, g=SH['g'], dt=jnp.zeros(len(g))); up = lambda t: sum(S.up({'s%d' % s: t[str(s)]}, T) for s in LV)
    def sound(P, key): r = r0 + up(P['t']); gg = g + 5e-4 * jnp.tanh(P['dt']) * vo; y, X = engine3(c, r, P['g'], gg, [key], False, rel); return r, gg, y[0], X
    def loss(P, key, HP):
        r, gg, y, X = sound(P, key); l = specloss_(mx, lms(y, fl), mk, ok, T).mean(); h = HB.dist(HB.feats(HP, (y * w)[None]), FX, ok[None]).mean() if a.hub else 0.; b = bandloss(y, x, gg, pm)[0] if a.band else 0.; return a.spec * l + a.hub * h + a.band * b + smoothcost(X, 1, T, a.smc) + .01 * rawcost(r), jnp.stack([l, h, b])
    sch = lambda lr: optax.join_schedules([optax.linear_schedule(.1 * lr, lr, 20), optax.cosine_decay_schedule(lr, max(a.steps - 20, 1), .05)], [20]); lab = lambda P: dict(t={k: 't' for k in P['t']}, g={k: 'g' for k in P['g']}, dt='d'); opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform(dict(t=optax.adam(sch(a.lr), b2=.98), g=optax.adam(sch(.01), b2=.98) if a.const else optax.set_to_zero(), d=optax.adam(sch(.03), b2=.98) if a.times else optax.set_to_zero()), lab)); st = opt.init(P)
    @jax.jit
    def step(P, st, key, HP): (_, v), gr = jax.value_and_grad(loss, has_aux=True)(P, key, HP); f = jax.tree.reduce(lambda u, z: u & jnp.all(jnp.isfinite(z)), gr, True); gr = jax.tree.map(lambda z: jnp.where(f, z, 0), gr); u, st = opt.update(gr, st, P); return optax.apply_updates(P, u), st, v, f
    key = jax.random.PRNGKey(0); L = []; bad = 0; t0 = time.time(); hp = HP if a.hub else None
    for k in range(a.steps):
        key, z = jax.random.split(key); P, st, v, f = step(P, st, z, hp); L.append(v); bad += not bool(f)
        if k in (0, 9) or (k + 1) % 200 == 0: print(i, k + 1, 'spec %.3f hub %.4f band %.3f' % tuple(np.mean([np.asarray(q) for q in L[-20:]], 0)), 'bad', bad, '%.0f s' % (time.time() - t0), flush=True)
    r, gg, y, _ = jax.jit(sound)(P, jax.random.PRNGKey(99)); g_ = np.asarray(gg, float)[:NG]; g_ = np.sort(g_); np.savez(f'{a.out}/{i}.npz', raw=np.asarray(r)[:n], gci=np.concatenate([d['gci'][~keep], g_])); pickle.dump({**q, 'SH': dict(net=jax.tree.map(np.asarray, SH['net']), g=jax.tree.map(np.asarray, P['g']))}, open(f'{a.out}/{i}.pkl', 'wb')); sf.write(f'{a.out}/{i}.wav', np.clip(np.asarray(y)[:int(d['dur'] * 16000)], -1, 1), 16000)
json.dump(vars(a), open(a.out + '/args.json', 'w'))
