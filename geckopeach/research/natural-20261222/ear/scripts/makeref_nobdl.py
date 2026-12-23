"""makeref_nobdl.py <repo> <work dir> <dir with ARCTIC parquet files>: the reference and the scale of ear.py WITHOUT the speaker bdl -> ear-ref-nobdl.npz, ear-scale-nobdl.json.
Same method as material.py, feats.py, makeref.py and evalear.py; the PCA axes stay those of ear-ref.npz (one of 15 systems in their fit was bdl). Rules: controller-20261223/gate/README.md, section 2."""
import glob, io, json, os, subprocess, sys, time, zlib
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1')
import numpy as np, pyarrow.parquet as pq, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); E = H + '/..'; sys.path[:0] = [H, E]
import ear, faults as F, jax
from norm import norm
R, W, PQ = sys.argv[1:4]; S = [s['id'] for s in json.load(open(E + '/sentences.json'))]; HALF = sorted(S[1::5] + S[3::5])[:24][::2]; SP = 'rms aew clb slt ljm lnh'.split(); FT = [f for f in F.FAULTS if f not in ('noise20', 'slow')]
os.makedirs(W + '/feat', exist_ok=True); half = {i: k // 2 % 2 for k, i in enumerate(sorted(S))}; P, Z = ear.models(); run = jax.jit(lambda y: ear.wavlm.apply(P, y, 9)); V = {l: (np.asarray(Z[f'm{l}']), np.asarray(Z[f'V{l}'])) for l in (6, 9)}
def feat(x, fs, seed):
    """pooled mean and SD of layer 7, frames of layers 6 and 9 in the PCA space, of the active frames"""
    y, m = ear.pad(norm(x, fs, seed)); h = np.asarray(run(y)); m = m > 0; return np.concatenate([h[7][m].mean(0), h[7][m].std(0)]), (h[6][m] - V[6][0]) @ V[6][1], (h[9][m] - V[9][0]) @ V[9][1]
def save(n, D): np.savez(f'{W}/feat/{n}.npz', ids=list(D), p7=np.array([D[i][0] for i in D]), nf=[len(D[i][1]) for i in D], f6=np.concatenate([D[i][1] for i in D]), f9=np.concatenate([D[i][2] for i in D])); print(time.strftime('%H:%M:%S'), n, len(D), flush=True)
for s in SP:
    if os.path.exists(f'{W}/feat/{s}.npz') and (s not in ('rms', 'clb', 'slt') or os.path.exists(f'{W}/feat/{s}+{FT[-1]}.npz')): continue
    X = {}
    for r in pq.read_table(f'{PQ}/{s}.parquet').to_pylist():
        i = r['file'][:-4].split('-')[-1]
        if i in S: X[i] = sf.read(io.BytesIO(r['audio']['bytes']))
    save(s, {i: feat(*X[i], zlib.crc32(('real-' + s + i).encode())) for i in sorted(X)})
    for f in FT if s in ('rms', 'clb', 'slt') else ():
        save(f'{s}+{f}', {i: feat(getattr(F, f)(norm(*X[i], 0, floor=False).astype(np.float64), np.random.default_rng(zlib.crc32((f + i).encode()))), 16000, zlib.crc32((f'real-{s}+{f}' + i).encode())) for i in HALF if i in X})
for v in ('man', 'woman'):
    if os.path.exists(f'{W}/feat/{v}-now.npz'): continue
    if not os.path.isdir(W + '/eng'): os.makedirs(W + '/eng'); subprocess.run(f'cd {R} && git archive 88346a67e geckopeach/src geckopeach/data geckopeach/tools | tar x -C {W}/eng', shell=True, check=True)
    subprocess.run(['node', H + '/render.mjs', W + '/eng', v, E + '/sentences.json', f'{W}/raw-{v}'], check=True); save(v + '-now', {i: feat(*sf.read(f'{W}/raw-{v}/{i}.wav'), zlib.crc32((v + '-now' + i).encode())) for i in sorted(S)})
D = {os.path.basename(p)[:-4]: {k: q for k, q in np.load(p).items()} for p in glob.glob(W + '/feat/*.npz')}; rng = np.random.default_rng(0)
def ridge(R, M, lam=.3):  # as evalear.py
    A = np.concatenate(R + M); w = np.concatenate([np.full(len(r), 1 / len(R) / len(r)) for r in R] + [np.full(len(m), 1 / len(M) / len(m)) for m in M]); y = np.r_[-np.ones(sum(map(len, R))), np.ones(sum(map(len, M)))]
    c = np.concatenate(R); mu, sd = c.mean(0), c.std(0) + 1e-4; Q = (A - mu) / sd; w = w / w.sum(); m = w @ Q; ym = w @ y; q = np.sqrt(w)[:, None]; B = (Q - m) * q; K = B @ B.T; a = np.linalg.solve(K + lam * np.trace(K) / len(K) * np.eye(len(K)), (y - ym) * q[:, 0]); v = B.T @ a
    return lambda x: ((x - mu) / sd - m) @ v + ym
hh = lambda n: np.array([half[i] for i in D[n]['ids']]); clips = lambda n, l: np.split(D[n][f'f{l}'].astype(np.float32), np.cumsum(D[n]['nf'])[:-1])
def fit7(k, h): t = lambda n: D[n]['p7'][hh(n) != h] if h is not None else D[n]['p7']; return ridge([t(s) for s in SP if s != k], [t(n) for n in D if '+' in n and n.split('+')[0] != k])
def bank(l, k, h): X = np.concatenate([x for s in SP if s != k for x, i in zip(clips(s, l), D[s]['ids']) if h is None or half[i] != h]); return X[rng.choice(len(X), 9000, False)]
def near(x, b): d = (x ** 2).sum(1)[:, None] + (b ** 2).sum(1)[None] - 2 * x @ b.T; return float(np.sqrt(np.maximum(d.min(1), 1e-6)).mean())
O = {}
for n in SP + ['man-now', 'woman-now']:
    k = n if n in SP else None; o = np.zeros((len(D[n]['ids']), 3))
    for h in (0, 1):
        g = fit7(k, h); q = hh(n) == h; o[q, 2] = g(D[n]['p7'][q])
        for j, l in enumerate((6, 9)):
            b = bank(l, k, h); o[q, j] = [near(x, b) for x, u in zip(clips(n, l), q) if u]
    O[n] = o.mean(0); print(n, np.round(O[n], 3), flush=True)
z = np.mean([O[s] for s in SP], 0); u = (O['man-now'] + O['woman-now']) / 2; old = json.load(open(E + '/ear-scale.json')); sc = {k: [round(float(a), 4), round(float(b), 4)] for k, a, b in zip(('near6', 'near9', 'fault7'), z, u)}; sc['utmos'] = old['utmos']; print('old', old, '\nnew', sc)
z0 = np.load(E + '/ear-ref.npz'); o = {k: z0[k] for k in ('m6', 'V6', 'm9', 'V9')}
for l in (6, 9): X = bank(l, None, None); s = np.abs(X).max(0) / 127; o[f's{l}'] = s.astype(np.float32); o[f'b{l}'] = np.round(X / s).astype(np.int8)
f = fit7(None, None); b = f(np.zeros((1, 1536)))[0]; o['w'] = (f(np.eye(1536)) - b).astype(np.float32); o['b'] = np.float32(b)
np.savez_compressed(E + '/ear-ref-nobdl.npz', **o); json.dump(sc, open(E + '/ear-scale-nobdl.json', 'w'))
