"""Controls of the engine fitted to a sound of the teacher, with gradients through the training copy of the engine. Arms and losses: ../README.md, section 3.
  python3 fit.py <person.pkl of inputs.py> <out folder> <now|c|a|b> <id,id,...> [--steps 500] [--size .5] [--phase 4] [--noise .3] [--hub 8.6] [--every 100]
Writes <out>/<arm>/<id>.npz (raw: 29 controls each 10 ms after the means; gci; am, br of arm b; log) and <id>.wav (training copy, 16 kHz). TRACT_SO: the compiled tract.c."""
import argparse, json, os, pickle, sys, time; from functools import partial; H = os.path.dirname(os.path.abspath(globals().get('__file__', sys.argv[0]))); G = H + '/../../..'; sys.path[:0] = [H, G + '/research/text-20261229/scripts']
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads=2'); os.environ.setdefault('NT', '2')
import numpy as np, soundfile as sf; from drive import *; from net3 import BatchR, irregular; sys.path[:0] = [R0 + '/signal', R0 + '/speakers']
from hubloss import Hub; import optax, rich
ap = argparse.ArgumentParser(); [ap.add_argument(k) for k in ('data', 'out', 'arm', 'ids')]
for k, d in dict(steps=500, every=100, T=464).items(): ap.add_argument('--' + k, type=int, default=d)
for k, d in dict(size=.5, phase=4., noise=.3, hub=8.6, smc=.15, lr=.03, move=.0006, ridge=.02, jump=.05).items(): ap.add_argument('--' + k, type=float, default=d)
a = ap.parse_args(); T = a.T; L = T * 480; os.makedirs(f'{a.out}/{a.arm}', exist_ok=True); D = pickle.load(open(a.data, 'rb')); SHIFT, D = D['shift'], D['D']; MID = -.8096590042114258
q = load(G + '/research/text-20261229/nets/hear2-48min.pkl'); SH = fold(q['SH'], [1.]); c = tube(q['sections']); g_ = SH['g']; TAB = jnp.asarray(rich.curves(100.8)); NM_ = 12; MO = jnp.asarray([j < NM_ or j > 26 for j in range(29)])
start = jax.jit(lambda i, l, p, m: net(hearing(SH['net'], m), i, l, p)[0]); LV = (1, 4, 16); up = lambda t, K=T: sum(S.up({'s' + k: v}, K) for k, v in t.items()); means = lambda x: jnp.where(MO, smooth(x[None], 7)[0], smooth(x[None], 3)[0])
HB = Hub(W0 + 'signal/hubert/pytorch_model.bin', W0 + 'signal/stats.npz', [7], 1, T); mk = [jnp.asarray(v) for v in masks(1, T)]; P_ = 160; NB_ = 80; TAU = np.arange(-P_, P_) / P_; WIN = jnp.asarray(.5 + .5 * np.cos(np.pi * TAU), jnp.float32)
def two(x, g):
    """(N, harmonics 1 to 80) complex: frames of two periods round each closing, stretched to one length"""
    n = x.shape[0]; X = jnp.fft.irfft(jnp.pad(jnp.fft.rfft(x), (0, 3 * n // 2)), 4 * n) * 4; T1 = jnp.append(jnp.diff(g), .008); T0 = jnp.concatenate([T1[:1], T1[:-1]]); p = jnp.clip((g[:, None] + jnp.where(TAU < 0, T0[:, None], T1[:, None]) * TAU) * 64000, 0, 4 * n - 2); i = p.astype(int); f = p - i; s = (X[i] * (1 - f) + X[i + 1] * f) * WIN; return jnp.fft.rfft(jnp.roll(s, -P_, 1), axis=1)[:, 2:2 * NB_ + 1:2] / P_
def harmonics(y, Fx, g, on):
    """distance of the sizes (dB) and of the phases (0 to 2); weights: equal for the ear, phases only where the harmonic is strong"""
    Fy = two(y, g[0]); T2 = .5 * (jnp.append(jnp.diff(g[1]), .008) + jnp.concatenate([jnp.full(1, .008), jnp.diff(g[1])])); f = jnp.arange(1, NB_ + 1) / T2[:, None]; w = on[:, None] * jax.nn.sigmoid((7000 - f) / 50) / (700 + f); ax = jnp.abs(Fx); fl = .0056 * ax.max(1, keepdims=True) + 1e-5; l = lambda v: 10 * jnp.log10(v.real ** 2 + v.imag ** 2 + fl ** 2)
    d = l(Fy) - l(Fx); si = jnp.sum((jnp.sqrt(d * d + 1) - 1) * w) / jnp.sum(w); w2 = w * ax ** 2 / (ax ** 2 + (3 * fl) ** 2); co = (Fy * jnp.conj(Fx)).real / jnp.sqrt((jnp.abs(Fy) ** 2 + fl ** 2 * .1) * (ax ** 2 + 1e-12)); return si, jnp.sum((1 - co) * w2) / jnp.sum(w2)
def speeds(X, n):
    """tongue, lips and tube: mean speed over the limit of VMAX, % of the steps over the limit"""
    V = np.stack([np.abs(np.diff(np.asarray(X[k])[:n])) / .01 / S.VMAX[k] for k in S.ART]); return float(V.mean()), float(100 * (V > 1).mean())
def prepare(i):
    d = D[i]; n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); fl = d['flt'].copy(); fl[:, 12] += SHIFT - MID; r0 = start(d['idx'][j][None], fl[j][None], d['pr'][j][None], jnp.asarray(picture(d, Z)[j][None], jnp.float32)); x = np.zeros(T * 160, np.float32); m = min(len(d['x']), len(x)); x[:m] = -d['x'][:m]; x = jnp.asarray(x); keep = d['gci'] > .001; g = d['gci'][keep]; NG = len(g); N = 600; BatchR({i: d}, [i], 1, 120, np.random.default_rng(0)).crop(i, 0); pm = d['pm'][keep].copy(); pm[:2] = False; pm[-4:] = False; v = d['vo'][keep] > 0; on = np.r_[False, v[:-2] & v[1:-1] & v[2:], False] & (np.r_[1, np.diff(g)] < .02) & (np.r_[np.diff(g), 1] < .02); pad = lambda u: jnp.asarray(np.r_[u, np.zeros(N - NG)], jnp.float32); fl_ = melfloor(x, 1); ok = jnp.asarray((np.arange(T) < n - 2).astype(np.float32)); gp = jnp.asarray(np.append(g, g[-1] + .008 * np.arange(1, N - NG + 1)), jnp.float32); w = jnp.repeat(ok, 160)
    return dict(r0=r0, x=x, g=gp, vo=pad(v), on=pad(on), pm=pad(pm), ok=ok, w=w, rel=relpad([[p, r, 1e3, v_, h, stopof(d, p)] for p, r, v_, h in d['rel']]), fl=fl_, mx=lms(x, fl_), FX=HB.feats(HB.P, (x * w)[None]), Fx=two(x, gp), ix=irregular(x, gp, pad(pm))), n, NG, keep, d
def sound(P, b, key):
    r = b['r0'] + means(up(P['t'])); g = b['g'] + a.move * jnp.tanh(P['dt']) * b['vo'] if a.arm in 'ab' else b['g']; more = None
    if a.arm == 'b': t = g * 100; i = jnp.clip(t.astype(int), 0, T - 2); f = jnp.clip(t - i, 0, 1); k1, key = jax.random.split(key); more = rich.added(TAB, g, r[i, 21] * (1 - f) + r[i + 1, 21] * f, P['am'], P['b0'] + up(P['br']), rich.noises(k1, S_NZ, L), L)
    y, X = engine3(c, r, g_, g, [key], False, b['rel'], more=more); return r, g, y[0], X
from net import _NZ as S_NZ
def loss(P, b, key, HP, hub):
    r, g, y, X = sound(P, b, key); l = specloss_(b['mx'], lms(y, b['fl']), mk, b['ok'], T).mean(); h = HB.dist(HB.feats(HP, (y * b['w'])[None]), b['FX'], b['ok'][None]).mean() if hub else 0.; gl = b['g'] + P['lag']; si, ph = harmonics(y, b['Fx'], (gl, b['g']), b['on']); d = irregular(y, gl, b['pm']) - b['ix']; w = b['pm'][:, None] / (b['pm'].sum() + 1); no = jnp.sum((jnp.sqrt(d * d + 1) - 1) * w) / 7; o = l + 2 * a.hub * h + smoothcost(X, 1, T, a.smc) + .01 * rawcost(r)
    if a.arm in 'ab': o = o + a.size * si + a.phase * ph + a.noise * no
    if a.arm == 'b': o = o + a.ridge * jnp.mean(P['am'] ** 2) + a.jump * jnp.mean(jnp.diff(P['am'], axis=0) ** 2)
    return o, jnp.stack([l, h, si, ph, no])
def sched(lr): return optax.join_schedules([optax.linear_schedule(.1 * lr, lr, 20), optax.cosine_decay_schedule(lr, max(a.steps - 20, 1), .05)], [20])
rate = dict(t=a.lr, dt=.03, lag=2e-6, am=.02, b0=.05, br=.03); opt = optax.chain(optax.clip_by_global_norm(5.), optax.multi_transform({k: optax.adam(sched(v), b2=.98) for k, v in rate.items()}, lambda P: {k: jax.tree.map(lambda _: k, v) for k, v in P.items()}))
@partial(jax.jit, static_argnums=5)
def step(P, st, b, key, HP, hub):
    (_, v), gr = jax.value_and_grad(loss, has_aux=True)(P, b, key, HP, hub); f = jax.tree.reduce(lambda u, z: u & jnp.all(jnp.isfinite(z)), gr, True); gr = jax.tree.map(lambda z: jnp.where(f, z, 0), gr); u, st = opt.update(gr, st, P); return optax.apply_updates(P, u), st, v, f
one = jax.jit(sound); look = jax.jit(lambda P, b, key, HP: loss(P, b, key, HP, True)[1]); lagof = jax.jit(lambda y, b, l: harmonics(y, b['Fx'], (b['g'] + l, b['g']), b['on'])[1])
for i in a.ids.split(','):
    if os.path.exists(f'{a.out}/{a.arm}/{i}.wav'): continue
    b, n, NG, keep, d = prepare(i); P = dict(t={str(s): jnp.zeros((T // s + 2, 29)) for s in LV}, dt=jnp.zeros(600), lag=jnp.float32(0.))
    if a.arm == 'b': P |= dict(am=jnp.zeros((600, 16)), b0=jnp.full(16, -4.5), br={str(s): jnp.zeros((T // s + 2, 16)) for s in (4, 16)})
    y0 = one(P, b, jax.random.PRNGKey(99))[2]; ls = np.arange(-8, 25) / 1e4; ph = [float(lagof(y0, b, l)) for l in ls]; P['lag'] = jnp.float32(ls[int(np.argmin(ph))]); lag0 = float(P['lag']); st = opt.init(P); key = jax.random.PRNGKey(0); log = [[0, *np.asarray(look(P, b, jax.random.PRNGKey(98), HB.P)).tolist()]]; bad = 0; t0 = time.time(); buf = []; print(i, a.arm, 'lag %.1f ms' % (1e3 * lag0), 'start: spec %.3f hub %.4f size %.3f phase %.3f noise %.3f' % tuple(log[0][1:]), flush=True)
    for k in range(a.steps if a.arm != 'now' else 0):
        key, z = jax.random.split(key); P, st, v, f = step(P, st, b, z, HB.P, k % 2 == 0); buf.append(v); bad += not bool(f)
        if (k + 1) % a.every == 0: m = np.array(buf); buf = []; m[m[:, 1] == 0, 1] = np.nan; log.append([k + 1, *np.nanmean(m, 0).tolist()]); print(i, k + 1, 'spec %.3f hub %.4f size %.3f phase %.3f noise %.3f' % tuple(log[-1][1:]), 'bad', bad, '%.0f s' % (time.time() - t0), flush=True)
    r, g, y, X = one(P, b, jax.random.PRNGKey(99)); y = np.asarray(y); assert np.isfinite(y).all(); log.append([-1, *np.asarray(look(P, b, jax.random.PRNGKey(98), HB.P)).tolist()]); sp = speeds(X, n); ex = {}
    if a.arm == 'b': A = np.asarray(P['am'])[:NG][np.asarray(b['on'])[:NG] > 0]; ex = dict(am=np.asarray(P['am'])[:NG], br=np.asarray(P['b0'] + up(P['br']))[:n]); print('   amounts: size %.3f, change from pulse to pulse %.3f' % (np.sqrt((A ** 2).mean()), np.sqrt((np.diff(A, axis=0) ** 2).mean())))
    gg = np.sort(np.asarray(g, float)[:NG]); np.savez(f'{a.out}/{a.arm}/{i}.npz', raw=np.asarray(r)[:n], gci=np.concatenate([d['gci'][~keep], gg]), first=int((~keep).sum()), log=np.array(log), speed=np.array(sp), lag=float(P['lag']), seconds=time.time() - t0, **ex); print('   end: spec %.3f hub %.4f size %.3f phase %.3f noise %.3f' % tuple(log[-1][1:]), 'speed %.3f, over the limit %.1f %%' % sp, 'closings moved %.2f ms' % (1e3 * np.abs(np.asarray(g - b['g'])[:NG]).mean()), flush=True); sf.write(f'{a.out}/{a.arm}/{i}.wav', np.clip(y[:int(d['dur'] * 16000)], -1, 1), 16000, subtype='FLOAT')
json.dump(vars(a), open(f'{a.out}/{a.arm}/args.json', 'w'))
