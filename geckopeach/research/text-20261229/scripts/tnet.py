"""The network T: phones, times, pitch (and the level of the vowels) -> the sound picture of Kokoro, 40 bands, a frame each 10 ms.
  python3 tnet.py train <out dir> <minutes> <seed> --pics '<glob of pics-*.xz>' [--dev dev.pkl] [--predict a.pkl,b.pkl] [--move 0.25] [--nolevel] [--width 192] [--hours h] [--every 500] [--start net.npz] [--shift s]
Never trained: texts whose id starts with h, and the files of --dev and --predict. Goal: the mean absolute error in units of hear.json, plus (--move) a cost for the local movement: ln of the variance of the differences in time and in frequency in patches of 11 frames x 5 bands.
Writes net.npz, numbers.json, pred-<name>.pkl {id: (frames, 40) in the units of hear.picture()} for the files of --predict (say.py or speech.py --keep)."""
import argparse, glob, json, os, pickle, sys, time
import numpy as np
from feat import *
SHIFT = -.8096590042114258  # person.py on 24 minutes of Kokoro: his median pitch against that of bdl
_z = json.load(open(H + '/../../../ci/sound/hear.json')); MU, SD = np.array(_z['mean'], np.float32), np.array(_z['spread'], np.float32); DIL = (1, 2, 4, 8, 1, 2, 4, 8)
import jax, jax.numpy as jnp, optax
def init(seed, C, F):
    r = np.random.default_rng(seed); g = lambda *s: jnp.asarray(r.normal(size=s) / np.sqrt(s[0]), jnp.float32); return dict(a=g(5 * FV.shape[1] + F, C), ab=jnp.zeros(C), L=[dict(k=jnp.asarray(r.normal(size=(5, C)) * .4, jnp.float32), g=g(C, 2 * C), gb=jnp.zeros(2 * C), o=g(C, C) * .3, ob=jnp.zeros(C)) for _ in DIL], o=g(C, 40) * .1, ob=jnp.zeros(40))
def net(P, idx, F, key=None):
    x = jnp.concatenate([jnp.asarray(FV)[idx].reshape(*idx.shape[:2], -1), F], -1); h = x @ P['a'] + P['ab']
    for n, (q, d) in enumerate(zip(P['L'], DIL)):
        T = h.shape[1]; e = jnp.pad(h, ((0, 0), (2 * d, 2 * d), (0, 0))); y = sum(e[:, j * d:j * d + T] * q['k'][j] for j in range(5)); u, v = jnp.split(y @ q['g'] + q['gb'], 2, -1); r = (jnp.tanh(u) * jax.nn.sigmoid(v)) @ q['o'] + q['ob']
        if key is not None: r = r * jax.random.bernoulli(jax.random.fold_in(key, n), .92, (r.shape[0], 1, r.shape[2])) / .92
        h = h + r
    return h @ P['o'] + P['ob']
def load(f): z = np.load(f); P = dict(L=[{} for _ in DIL]); [P.__setitem__(k, jnp.asarray(z[k])) if '/' not in k else P['L'][int(k.split('/')[0])].__setitem__(k.split('/')[1], jnp.asarray(z[k])) for k in z.files if k != 'about']; return P, json.loads(str(z['about']))
def save(f, P, about): np.savez(f, about=json.dumps(about), **{k: np.asarray(v, np.float32) for k, v in P.items() if k != 'L'}, **{f'{i}/{k}': np.asarray(v, np.float32) for i, q in enumerate(P['L']) for k, v in q.items()})
def pictures(P, X, about):
    """{id: (idx, flt)} -> {id: picture in the units of hear.picture()}"""
    f = jax.jit(lambda i, F: net(P, i, F)); O = {}
    for i, (idx, F) in X.items(): n = len(idx); T = -(-n // 200) * 200; j = np.minimum(np.arange(T), n - 1); O[i] = np.asarray(f(idx[j][None], np.asarray(F, np.float32)[j][None, :, :about['inputs']])[0])[:n]
    return O
def numbers(X, Y, Q):
    """error in speech (dB), share of the movement of the picture that is not explained, movement of ours over that of Kokoro. Under 55 dB below the loudest: one floor"""
    y = np.concatenate([Y[i] for i in X]) * SD + MU; q = np.concatenate([Q[i] for i in X]) * SD + MU; ok = np.concatenate([X[i][0][:, 2] > 0 for i in X]); fl = np.percentile(y.max(1), 95) - 55; y, q = np.maximum(y, fl), np.maximum(q, fl); e = ((y - q)[ok] ** 2).mean(); dy, dq = [(v[2:] - v[:-2])[ok[1:-1]].std() for v in (y, q)]
    return dict(error_dB=round(float(e ** .5), 3), not_explained=round(float(e / ((y[ok] - y[ok].mean(0)) ** 2).mean()), 4), movement=round(float(dq / dy), 3), spread=round(float((q[ok].std(0) / y[ok].std(0)).mean()), 3))
if __name__ == '__main__' and sys.argv[1] == 'train':
    ap = argparse.ArgumentParser(); ap.add_argument('x'); ap.add_argument('out'); ap.add_argument('minutes', type=float); ap.add_argument('seed', type=int); ap.add_argument('--pics', default=''); ap.add_argument('--dev', default=''); ap.add_argument('--more', default='', help='files of say.py with sound to train on'); ap.add_argument('--predict', default=''); ap.add_argument('--move', type=float, default=0.); ap.add_argument('--nolevel', action='store_true'); ap.add_argument('--width', type=int, default=192); ap.add_argument('--hours', type=float, default=1e9); ap.add_argument('--every', type=int, default=500); ap.add_argument('--lr', type=float, default=2e-3); ap.add_argument('--start', default='', help='go on from this net.npz'); ap.add_argument('--shift', type=float, default=SHIFT, help='middle pitch of the teacher against that of bdl'); a = ap.parse_args(); SHIFT = a.shift; os.makedirs(a.out, exist_ok=True); t0 = time.time(); say = lambda *z: print(*z, flush=True)
    F = 25 - a.nolevel; X, Y, sec, bad = {}, {}, 0., 0
    def sound(f): o = {}; [o.__setitem__(i, (lambda x: (inputs(d, len(x) / 16000, SHIFT), (raw(x, int(len(x) / 16000 * 100) + 2) - MU) / SD))(level(d['x'].astype(float)))) for i, d in pickle.load(open(f, 'rb')).items()]; return o
    for f in sorted(glob.glob(a.pics)) if a.pics else []:
        for i, d in loadpics(f).items():
            try: x = inputs(d, d['dur'], SHIFT)
            except Exception: bad += 1; continue
            if len(x[0]) != len(d['pic']) or not np.isfinite(x[1]).all(): bad += 1; continue
            X[i] = (x[0], x[1][:, :F].astype(np.float16)); Y[i] = d['pic']; sec += d['dur'] * (i[0] != 'h')
            if sec > a.hours * 3600: break
        if sec > a.hours * 3600: break
    U = lambda y: ((y.astype(np.float32) + LOW) - MU) / SD if y.dtype == np.uint8 else y.astype(np.float32)
    for f in filter(None, a.more.split(',')):
        for i, (x, y) in sound(f).items(): X[i] = (x[0], x[1][:, :F].astype(np.float16)); Y[i] = y.astype(np.float16); sec += len(y) / 100
    tr = [i for i in X if i[0] != 'h']; va = [i for i in X if i[0] == 'h'][:200]; dev = sound(a.dev) if a.dev else {}; DX, DY = {i: v[0] for i, v in dev.items()}, {i: v[1] for i, v in dev.items()}; L = np.array([len(Y[i]) for i in tr], float); P = load(a.start)[0] if a.start else init(a.seed, a.width, F); about = dict(shift=SHIFT, inputs=F, width=a.width, seed=a.seed, move=a.move, hours_of_speech=round(sec / 3600, 3), sentences=len(tr)); say('values', sum(v.size for v in jax.tree.leaves(P)), about, 'left out', bad, 'held out', len(va), len(dev), 'data %.0f s' % (time.time() - t0)); assert not set(tr) & set(dev)
    K, B = 160, 16; frac = lambda: min(1., (time.time() - t1) / (a.minutes * 60 - (t1 - t0))); opt = optax.chain(optax.clip_by_global_norm(1.), optax.inject_hyperparams(optax.adamw)(learning_rate=a.lr, weight_decay=.01)); st = opt.init(P); EM = P; r = np.random.default_rng(a.seed)
    def lv(M):
        def box(v): c = jnp.pad(jnp.cumsum(v, 1), ((0, 0), (1, 0), (0, 0))); v = c[:, 11:] - c[:, :-11]; c = jnp.pad(jnp.cumsum(v, 2), ((0, 0), (0, 0), (1, 0))); return (c[:, :, 5:] - c[:, :, :-5]) / 55
        return [jnp.log(jnp.maximum(box(g ** 2) - box(g) ** 2, 0) + 1e-3) for g in (M[:, 1:] - M[:, :-1], M[:, :, 1:] - M[:, :, :-1])]
    def loss(P, i, F, y, ok, k): p = net(P, i, F, k); l = (jnp.abs(p - y).mean(-1) * ok).sum() / ok.sum(); q = ok[:, :, None]; return (l + a.move * .5 * sum(jnp.abs(u - v).mean() for u, v in zip(lv(p * q), lv(y * q)))) if a.move else l
    @jax.jit
    def step(P, EM, st, i, F, y, ok, k, d): l, g = jax.value_and_grad(loss)(P, i, F, y, ok, k); u, st = opt.update(g, st, P); P = optax.apply_updates(P, u); return P, jax.tree.map(lambda e, p: d * e + (1 - d) * p, EM, P), st, l
    def ev(n): o = {}; Q = pictures(EM, {i: X[i] for i in va}, about) if va else {}; o.update(held=numbers({i: X[i] for i in va}, {i: U(Y[i]) for i in va}, Q)) if va else 0; o.update(dev=numbers(DX, DY, pictures(EM, DX, about))) if dev else 0; T_ = tr[:60]; o.update(train=numbers({i: X[i] for i in T_}, {i: U(Y[i]) for i in T_}, pictures(EM, {i: X[i] for i in T_}, about))); o = dict(step=n, s=round(time.time() - t0), loss=round(float(np.mean(ls[-200:])), 4) if ls else None, **o); say(json.dumps(o)); hist.append(o); return o
    t1 = time.time(); n = 0; ls, hist = [], []; pr = L / L.sum(); key = jax.random.PRNGKey(a.seed)
    while time.time() - t0 < a.minutes * 60:
        I, F_, Yb, Ok = [], [], [], []
        for k in r.choice(len(tr), B, p=pr): i = tr[k]; m = len(Y[i]); s = r.integers(-20, max(-19, m - K + 20)); j = np.arange(s, s + K); ok = (j >= 0) & (j < m); j = j.clip(0, m - 1); I.append(X[i][0][j]); F_.append(X[i][1][j]); Yb.append(U(Y[i][j])); Ok.append(ok)
        st[1].hyperparams['learning_rate'] = jnp.asarray(a.lr * min(1, (n + 1) / 200) * max(.02, .5 * (1 + np.cos(np.pi * frac()))), jnp.float32); P, EM, st, l = step(P, EM, st, np.stack(I), np.stack(F_).astype(np.float32), np.stack(Yb), np.stack(Ok).astype(np.float32), jax.random.fold_in(key, n), min(.999, (n + 1) / (n + 10))); ls.append(float(l)); n += 1
        if n % a.every == 0: ev(n)
    o = ev(n); save(a.out + '/net.npz', EM, about); json.dump(dict(about=about, last=o, hist=hist), open(a.out + '/numbers.json', 'w'), indent=1)
if __name__ == '__main__':
    if sys.argv[1] == 'predict': P, about = load(sys.argv[2]); SHIFT = about.get('shift', SHIFT); files = sys.argv[4].split(','); out = sys.argv[3]
    else: P, about, files, out = EM, about, list(filter(None, a.predict.split(','))), a.out
    for f in files: d = pickle.load(open(f, 'rb')); X_ = {i: q['T'] for i, q in d['D'].items()} if 'D' in d else {i: inputs(q, len(q['x']) / 16000, SHIFT) for i, q in d.items()}; pickle.dump({i: v.astype(np.float16) for i, v in pictures(P, X_, about).items()}, open(f'{out}/pred-{os.path.basename(f)}', 'wb'), protocol=4); print('predicted', f, len(X_))
