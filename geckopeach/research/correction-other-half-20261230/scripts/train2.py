"""Learning that starts from a learned pulse form.   python3 train2.py <root of make.mjs + pack.py> <out folder> <name> <minutes> --start net.pkl [--resume 1: also the judges and the rates of <out>/<name>.state]
[--spread 1: weight of the distance between our two noises (0: the best mean, 1: the proper distance)] [--cx .5: weight of the complex value] [--dist 1: weight of the whole distance] [--adv 0: weight of the judges] [--fm 0: weight of their inner layers]
[--chance 0: chance numbers for each pulse, half of them slow] [--lr 3e-4] [--jlr 3e-4] [--first 0: steps that only the judges learn] [--fall 1: the rate falls to 5 % in this run] [--jw 1024,256 windows, --jp 2,3,5,7 periods of the judges] [--batch 8] [--sec 1]
[--cor folder of corner.mjs, --loud 2: the pulses get the sharp closing] [--split .5: weight of the parts of pulses and noise over 1 kHz (split.py), --p1 --p2: the part of the pulses]
Both noises of a crop get the same chance numbers, so a reward for chance can come only from the judges. All that the judges hear goes through one filter, 80 Hz to 7.2 kHz. Writes <name>.pkl (as train.py, for apply.py) and <name>.state."""
import argparse, sys, time, pickle; from model import *; import model, optax; from cor import add; from split import distance2, shares
ap = argparse.ArgumentParser(); [ap.add_argument(k) for k in ('root', 'out', 'name')]; ap.add_argument('minutes', type=float); [ap.add_argument('--' + k, type=type(d), default=d) for k, d in dict(start='', resume=0, spread=1., cx=.5, dist=1., adv=0., fm=0., chance=0, lr=3e-4, jlr=3e-4, first=0, fall=1, jw='1024,256', jp='2,3,5,7', batch=8, sec=1., seed=0, steps=10 ** 7, cor='', loud=2., split=0., p1=.9, p2=.75).items()]; a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
T = int(100 * a.sec); N = T * HOP; CH = a.chance; rng = np.random.default_rng(a.seed); Z = pickle.load(open(a.start, 'rb')); P = Z['P']; model.W = P['i']['w'].shape[1]; model.HID = P['B'][0]['a']['w'].shape[1]; JUDGE = a.adv > 0; assert Z['form'] == 'pulse' and not Z['fine']
for k in ('p1', 'n1'): P[k]['w'] = np.concatenate([P[k]['w'], np.zeros((model.W + 6 + CH - len(P[k]['w']), model.W), np.float32)])
P = jax.tree.map(jnp.asarray, P); ids = sorted(f.split('/')[-1][:-5] for f in glob.glob(a.root + '/true/*.json')); assert not any(i[0] in 'gh' for i in ids); D = {(i, k): add(load(a.root, i, k), a.cor, a.loud) for i in ids for k in ('true', 'text') if os.path.exists(f'{a.root}/{k}/{i}.json') and (not a.cor or os.path.exists(f'{a.cor}/{k}/{i}.cor'))}; tr = [q for q in D if q[0][0] != 'v']; ch = [q for q in D if q[0][0] == 'v'][:24]; sec = np.array([len(D[q]['t']) / 16000 for q in tr]); norm = lambda F: np.clip((F - Z['m']) / Z['s'], -4, 4)
NPP = int(NP * a.sec)
def crop(d, s, n1, n2):
    i = np.clip(np.arange(s - CTX, s + T + CTX), 0, len(d['F']) - 1); g = d['g'] * FS - s * HOP; per = np.diff(g, append=g[-1] + 140); k = np.flatnonzero((g > -HALFW) & (g < N + HALFW))[:NPP]; pad = lambda v, r: np.concatenate([v[k], np.full((NPP - len(k), *v.shape[1:]), r, np.float32)]).astype(np.float32); cut = lambda x: np.pad(x[s * HOP:s * HOP + N], (0, max(0, N - len(x[s * HOP:s * HOP + N])))).astype(np.float32) / 8192
    return dict(F=norm(d['F'][i]).astype(np.float32), Q=pad(d['Q'], 0.), g=pad(g, 1e5), T=pad(per, 140.), m=pad(np.ones(len(g)), 0.), v=cut(d['x'][0]), n1=cut(d['x'][n1]), n2=cut(d['x'][n2]), t=cut(d['t']))
def batch(rng, S=None):
    o = []
    for _ in range(a.batch): q = S[rng.integers(len(S))] if S else tr[rng.choice(len(tr), p=sec / sec.sum())]; d = D[q]; n = len(d['t']) // HOP; s = int(rng.integers(0, max(1, n - T))); m = rng.permutation(len(d['x']) - 1) + 1; o.append(crop(d, s, m[0], m[-1]))
    return {k: jnp.asarray(np.stack([u[k] for u in o])) for k in o[0]}
def chance(key, B, n, c):
    """chance numbers for each pulse: the first half new for each pulse, the second half slow (0.9 of the one before)"""
    e = jax.random.normal(key, (B, n, c)); h = c - c // 2; s = jax.lax.scan(lambda q, v: ((r := .9 * q + .436 * v), r), e[:, 0, h:], jnp.moveaxis(e[:, :, h:], 1, 0))[1]; return jnp.concatenate([e[:, :, :h], jnp.moveaxis(s, 0, 1)], -1)
# ---- judges: spectra of several windows, the wave folded by several periods
JW, JP = ([int(v) for v in s.split(',') if v] for s in (a.jw, a.jp)); ff = np.fft.rfftfreq(N, 1 / FS); BP = jnp.asarray(np.clip((ff - 60) / 40, 0, 1) * np.clip((7300 - ff) / 200, 0, 1), jnp.float32); clean = lambda x: jnp.fft.irfft(jnp.fft.rfft(x) * BP, N) / RMS
def judges(key):
    k = iter(jax.random.split(key, 90)); return dict(S=[[conv(next(k), 1, 16, 3, 9), conv(next(k), 16, 32, 3, 5), conv(next(k), 32, 48, 3, 5), conv(next(k), 48, 48, 3, 3), conv(next(k), 48, 1, 3, 3)] for _ in JW], Q=[[conv(next(k), 1, 16, 5, 1), conv(next(k), 16, 32, 5, 1), conv(next(k), 32, 64, 5, 1), conv(next(k), 64, 96, 5, 1), conv(next(k), 96, 1, 3, 1)] for _ in JP])
def judge(J, x):
    o, L = [], []
    for n, p5 in zip(JW, J['S']):
        w = jnp.asarray(.5 - .5 * np.cos(2 * np.pi * np.arange(n) / n), jnp.float32); S = jnp.fft.rfft(frames(x, n, n // 4) * w, axis=-1)[..., :int(n * 7200 / FS)] / np.sqrt(.375 * n); h = (jnp.log(jnp.sqrt(jnp.abs(S) ** 2 + 1e-9) + .004) / 2 + .5)[..., None]
        for j, p in enumerate(p5[:-1]): h = act(cv(p, h, ((1, 2), (2, 2), (1, 2), (1, 2))[j])); L.append(h)
        o.append(cv(p5[-1], h, (1, 1)))
    for r, p5 in zip(JP, J['Q']):
        m = x.shape[1] // r * r; h = x[:, :m].reshape(x.shape[0], m // r, r, 1)
        for j, p in enumerate(p5[:-1]): h = act(cv(p, h, (3, 1))); L.append(h)
        o.append(cv(p5[-1], h, (1, 1)))
    return o, L
J = judges(jax.random.PRNGKey(a.seed + 7)); og = optax.chain(optax.clip_by_global_norm(3.), optax.adam(a.lr, b1=.8, b2=.99)); oj = optax.chain(optax.clip_by_global_norm(3.), optax.adam(a.jlr, b1=.8, b2=.99)); sg, sj = og.init(P), oj.init(J); E_ = P; k0 = 0
if a.resume: S = pickle.load(open(f'{a.out}/{a.name}.state', 'rb')); P, E_, J, sg, sj = (jax.tree.map(jnp.asarray, S[q]) for q in ('P', 'E', 'J', 'sg', 'sj')); k0 = S['k']
print(a.name, vars(a), count(P), 'numbers;', count(J) if JUDGE else 0, 'in the judges;', len(tr), 'versions', flush=True)
def loss(P, J, b, key):
    z = chance(key, a.batch, NPP, CH); X = spectra(b['t']); y1 = correct(P, b, b['n1'], z, 'pulse'); d2 = d12 = 0.
    if a.split: p = correct(P, b, 0. * b['n1'], z, 'pulse'); d1 = distance2(spectra(y1), X, a.cx); l = a.dist * d1 + a.split * (d2 := shares(p, y1 - p, b['t'], b, a.p1, a.p2))
    else: S1 = spectra(y1); d1 = distance(S1, X, a.cx); l = a.dist * d1
    if a.spread and not a.split: S2 = spectra(correct(P, b, b['n2'], z, 'pulse')); d2, d12 = distance(S2, X, a.cx), distance(S1, S2, a.cx); l = a.dist * .5 * (d1 + d2 - a.spread * d12)
    g = f = 0.; yc = clean(y1)
    if JUDGE: s, L = judge(J, yc); _, R = judge(J, clean(b['t'])); g = sum(((1 - v) ** 2).mean() for v in s) / len(s); f = sum(jnp.abs(u - v).mean() / (jnp.abs(v).mean() + 1e-3) for u, v in zip(L, map(jax.lax.stop_gradient, R))) / len(L); l = l + a.adv * g + a.fm * f
    return l, (yc, jnp.stack([d1, d2 if a.split else .5 * (d1 + d2 - d12), jnp.asarray(g, float), jnp.asarray(f, float)]))
def jloss(J, y, t): (s, _), (r, _) = judge(J, y), judge(J, t); return sum(((1 - v) ** 2).mean() + (u ** 2).mean() for u, v in zip(s, r)) / len(s)
@jax.jit
def step(P, sg, J, sj, b, key, rate, on):
    (l, (y, e)), gr = jax.value_and_grad(loss, has_aux=True)(P, J, b, key); ok = jax.tree.reduce(lambda u, z: u & jnp.all(jnp.isfinite(z)), gr, True) & (on > 0); w = lambda new, old: jax.tree.map(lambda u, v: jnp.where(ok, u, v), new, old); u, s2 = og.update(gr, sg, P); P = w(optax.apply_updates(P, jax.tree.map(lambda z: rate * z, u)), P); sg = w(s2, sg); jl = 0.
    if JUDGE: jl, gj = jax.value_and_grad(jloss)(J, jax.lax.stop_gradient(y), clean(b['t'])); u, sj = oj.update(gj, sj, J); J = optax.apply_updates(J, jax.tree.map(lambda z: rate * z, u))
    return P, sg, J, sj, jnp.concatenate([jnp.stack([l]), e, jnp.stack([jl])])
look = jax.jit(lambda P, J, b, key: loss(P, J, b, key)[1][1]); r2 = np.random.default_rng(99); CB = [batch(r2, ch) for _ in range(4)]; held = lambda: np.mean([np.asarray(look(E_, J, b, jax.random.PRNGKey(k))) for k, b in enumerate(CB)], 0)
np_ = lambda t: jax.tree.map(np.asarray, t); minutes = Z.get('minutes', 0)
def save():
    pickle.dump(dict(P=np_(E_), arm=a.name, form='pulse', chance=CH, fine=False, still=False, m=Z['m'], s=Z['s'], steps=k, minutes=minutes + (time.time() - t0) / 60, how=vars(a)), open(f'{a.out}/{a.name}.pkl', 'wb')); pickle.dump(dict(P=np_(P), E=np_(E_), J=np_(J), sg=np_(sg), sj=np_(sj), k=k), open(f'{a.out}/{a.name}.state', 'wb'))
key = jax.random.PRNGKey(a.seed + 1 + k0); M = []; k = k0; rng = np.random.default_rng(a.seed + k0); step(P, sg, J, sj, batch(rng), key, 0., 0.); t0 = time.time(); print('choice before', held().round(4), flush=True); n = 0
while time.time() - t0 < 60 * a.minutes and n < a.steps:
    q = (time.time() - t0) / 60 / a.minutes; key, z = jax.random.split(key); P, sg, J, sj, v = step(P, sg, J, sj, batch(rng), z, min(1., .05 + n / 50) * ((.05 + .95 * np.cos(np.pi / 2 * q) ** 2) if a.fall else 1.), float(k >= a.first)); M.append(np.asarray(v)); k += 1; n += 1
    if k > a.first: E_ = jax.tree.map(lambda u, w: .995 * u + .005 * w, E_, P)
    if n == 20 or n % 250 == 0: print('%6d %5.1f min | learn: sum, distance, proper or parts, judged, layers, judges' % (k, (time.time() - t0) / 60), np.mean(M, 0).round(4), '| choice', held().round(4), flush=True); M = []; save()
save(); print('END', a.name, k, 'steps, %.1f min' % ((time.time() - t0) / 60), flush=True)
