"""Learning of one arm.   python3 train.py <root of make.mjs + pack.py> <out folder> <arm> <minutes> [--batch 8] [--lr 1e-3] [--seed 0] [--width 128 --hidden 256: size of the network] [--name of the file] [--start net.pkl: go on from this one]   [--cx .5: weight of the complex value in the distance] [--spread 1: weight of the distance between our two sounds]   (the learning rate falls with the time)
arms: mean (filter, best mean), energy (filter, chance, energy distance), judge (filter, chance, energy distance and judges), pulsemean, pulse, pulsej (the same three, pulse by pulse), still (one filter that stands still: pulse form without inputs), finemean, fine, finej (as pulsemean, pulse, pulsej; sees the teacher's fine spectrum)
Learns on the sentences a...(mic-) and n..., looks at 12 of the choice sentences v... Writes <out>/<arm>.pkl (mean of the weights over the last steps) and <arm>.log."""
import argparse, sys, time; from functools import partial; from model import *; import optax, pickle
ap = argparse.ArgumentParser(); [ap.add_argument(k) for k in ('root', 'out', 'arm')]; ap.add_argument('minutes', type=float); [ap.add_argument('--' + k, type=type(d), default=d) for k, d in dict(batch=8, lr=1e-3, steps=100000, seed=0, sec=1.0, adv=.1, fm=.5, begin=300, cx=.5, spread=1., width=128, hidden=256, start='', name='').items()]; a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
import model; model.W, model.HID = a.width, a.hidden; NAME = a.name or a.arm
FORM = 'filter' if a.arm in ('mean', 'energy', 'judge') else 'pulse'; MEAN = a.arm in ('mean', 'still', 'pulsemean', 'finemean'); CH = 0 if MEAN else 16; JUDGE = a.arm in ('judge', 'pulsej', 'finej'); FI = a.arm.startswith('fine'); T = int(100 * a.sec); N = T * HOP; rng = np.random.default_rng(a.seed); t0 = time.time()
ids = sorted(f.split('/')[-1][:-5] for f in glob.glob(a.root + '/true/*.json')); D = {(i, k): load(a.root, i, k) for i in ids for k in ('true', 'text') if os.path.exists(f'{a.root}/{k}/{i}.json')}; tr = [q for q in D if q[0][0] != 'v']; ch = [q for q in D if q[0][0] == 'v'][:24]; assert not any(q[0][0] == 'g' for q in D)
st = a.out + '/stats.npz'
if not os.path.exists(st): A = np.concatenate([D[q]['F'] for q in tr[::3]]); np.savez(st, m=A.mean(0), s=A.std(0) + .05)
Z = dict(np.load(st)); STILL = a.arm == 'still'; Z['s'] = Z['s'] * (1e12 if STILL else 1); norm = lambda F: np.clip((F - Z['m']) / Z['s'], -4, 4); sec = np.array([len(D[q]['t']) / 16000 for q in tr]); print(len(tr), 'versions of sentences, %.1f min of the teacher, read in %.0f s' % (sec.sum() / 120, time.time() - t0), flush=True)
def crop(d, s, n1, n2):
    """10 ms steps s to s + T. The features have CTX more steps at each side"""
    i = np.clip(np.arange(s - CTX, s + T + CTX), 0, len(d['F']) - 1); g = d['g'] * FS - s * HOP; per = np.diff(g, append=g[-1] + 140); k = np.flatnonzero((g > -HALFW) & (g < N + HALFW))[:NP]; pad = lambda v, r: np.concatenate([v[k], np.full((NP - len(k), *v.shape[1:]), r, np.float32)]).astype(np.float32); cut = lambda x: np.pad(x[s * HOP:s * HOP + N], (0, max(0, N - len(x[s * HOP:s * HOP + N])))).astype(np.float32) / 8192
    return dict(F=norm(d['F'][i]).astype(np.float32), Q=pad(d['Q'] * (not STILL), 0.), g=pad(g, 1e5), T=pad(per, 140.), m=pad(np.ones(len(g)), 0.), v=cut(d['x'][0]), n1=cut(d['x'][n1]), n2=cut(d['x'][n2]), t=cut(d['t']))
def batch(rng, S=None, B=None):
    o = []
    for _ in range(B or a.batch):
        q = S[rng.integers(len(S))] if S else tr[rng.choice(len(tr), p=sec / sec.sum())]; d = D[q]; n = len(d['t']) // HOP; s = int(rng.integers(0, max(1, n - T))); m = rng.permutation(len(d['x']) - 1) + 1; o.append(crop(d, s, m[0], m[-1]))
    return {k: jnp.asarray(np.stack([u[k] for u in o])) for k in o[0]}
P = init(jax.random.PRNGKey(a.seed), len(Z['m']), FORM, CH, FINE if FI else 0); print(a.arm, count(P), 'numbers in the correction', flush=True); J = judges(jax.random.PRNGKey(a.seed + 7)); print(count(J), 'in the judges') if JUDGE else None; distance = partial(distance, cx=a.cx)
if a.start: 
    O = pickle.load(open(a.start, 'rb'))['P']
    for k in ('p1', 'n1', 'h1'):
        if k in P and P[k]['w'].shape != O[k]['w'].shape: O[k]['w'] = np.concatenate([O[k]['w'], np.zeros((P[k]['w'].shape[0] - len(O[k]['w']), a.width), np.float32)])
    P = jax.tree.map(jnp.asarray, O)
og = optax.chain(optax.clip_by_global_norm(3.), optax.adam(a.lr, b1=.8, b2=.99)); oj = optax.chain(optax.clip_by_global_norm(3.), optax.adam(.6 * a.lr, b1=.8, b2=.99)); sg, sj = og.init(P), oj.init(J); shape = (a.batch, 2 * T if FORM == 'filter' else NP, CH)
def both(P, b, key): k1, k2 = jax.random.split(key); return correct(P, b, b['n1'], jax.random.normal(k1, shape), FORM, FI), correct(P, b, b['n2'], jax.random.normal(k2, shape), FORM, FI)
def loss(P, J, b, key, adv):
    X = spectra(b['t'])
    if MEAN: y = correct(P, b, b['n1'], jnp.zeros(shape), FORM, FI); return distance(spectra(y), X), (y, jnp.zeros(4))
    y1, y2 = both(P, b, key); S1, S2 = spectra(y1), spectra(y2); d1, d2, d12 = distance(S1, X), distance(S2, X), distance(S1, S2); l = d1 + d2 - a.spread * d12; e = jnp.stack([d1, d2, d12, 0.])
    if JUDGE:
        s, L = judge(J, y1); _, R = judge(J, b['t']); g = sum(((1 - v) ** 2).mean() for v in s) / len(s); f = sum(jnp.abs(u - v).mean() / (jnp.abs(v).mean() + 1e-3) for u, v in zip(L, map(jax.lax.stop_gradient, R))) / len(L); l = l + adv * (a.adv * g * 5 + a.fm * f); e = e.at[3].set(g)
    return l, (y1, e)
def jloss(J, y, t): (s, _), (r, _) = judge(J, y), judge(J, t); return sum(((1 - v) ** 2).mean() + (u ** 2).mean() for u, v in zip(s, r)) / len(s)
@jax.jit
def step(P, sg, J, sj, b, key, adv, rate):
    (l, (y, e)), gr = jax.value_and_grad(loss, has_aux=True)(P, J, b, key, adv); ok = jax.tree.reduce(lambda u, z: u & jnp.all(jnp.isfinite(z)), gr, True); gr = jax.tree.map(lambda z: jnp.where(ok, z, 0), gr); u, sg = og.update(gr, sg, P); P = optax.apply_updates(P, jax.tree.map(lambda z: rate * z, u)); jl = 0.
    if JUDGE: jl, gj = jax.value_and_grad(jloss)(J, jax.lax.stop_gradient(y), b['t']); u, sj = oj.update(gj, sj, J); J = optax.apply_updates(J, jax.tree.map(lambda z: rate * z, u))
    return P, sg, J, sj, jnp.concatenate([jnp.stack([l]), e, jnp.stack([jl, 1. - ok])])
look = jax.jit(lambda P, b, key: loss(P, J, b, key, 0.)[1][1] if not MEAN else jnp.stack([loss(P, J, b, key, 0.)[0]] * 4)); r2 = np.random.default_rng(99); CB = [batch(r2, ch) for _ in range(6)]
def held(P): e = np.mean([np.asarray(look(P, b, jax.random.PRNGKey(k))) for k, b in enumerate(CB)], 0); return e
b0 = CB[0]; base = np.mean([[float(distance(spectra(b['v'] + b['n1']), spectra(b['t']))), float(distance(spectra(b['v'] + b['n1']), spectra(b['v'] + b['n2'])))] for b in CB], 0); print('choice, no correction: distance %.4f, between two noises %.4f, energy distance %.4f' % (*base, 2 * base[0] - base[1]), flush=True)
E_ = P; key = jax.random.PRNGKey(a.seed + 1); M = []; k = 0; t0 = time.time(); used = 0.
save = lambda: pickle.dump(dict(P=jax.tree.map(np.asarray, E_), arm=a.arm, form=FORM, chance=CH, fine=FI, still=STILL, m=Z['m'], s=Z['s'], steps=k, minutes=(time.time() - t0) / 60), open(f'{a.out}/{NAME}.pkl', 'wb'))
while time.time() - t0 < 60 * a.minutes and k < a.steps:
    key, z = jax.random.split(key); P, sg, J, sj, v = step(P, sg, J, sj, batch(rng), z, float(k >= a.begin), min(1., .05 + k / 50) * (.05 + .95 * np.cos(np.pi / 2 * min(1., (time.time() - t0) / 60 / a.minutes)) ** 2)); M.append(np.asarray(v)); k += 1; E_ = jax.tree.map(lambda u, w: .995 * u + .005 * w, E_, P) if k > 200 else P
    if k in (1, 20) or k % 250 == 0: h = held(E_); print('%5d %5.1f min | learn' % (k, (time.time() - t0) / 60), np.round(np.mean(M, 0), 4), '| choice d %.4f %.4f between %.4f energy %.4f' % (h[0], h[1], h[2], h[0] + h[1] - h[2]), flush=True); M = []; save()
save(); print('END', a.arm, k, 'steps, %.1f min' % ((time.time() - t0) / 60), flush=True)
