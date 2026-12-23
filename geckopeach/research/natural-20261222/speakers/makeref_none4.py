"""Reference and scale of ear.py WITHOUT the four training speakers bdl rms slt clb: only aew ljm lnh -> <work>/ear-ref-none4.npz, ear-scale-none4.json (also copied here).   python3 -I makeref_none4.py <dir with ARCTIC parquet files of aew ljm lnh ahw eey jmk>
The method of ../ear/scripts/makeref_nobdl.py (its features of aew ljm lnh are kept in gate/ref/feat). The detector of fault7 learns from the faults of aew, ljm and lnh."""
import glob, io, json, os, sys, zlib
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np, pyarrow.parquet as pq, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); E = '/home/user/wt-gate/geckopeach/research/natural-20261222/ear'; G = '/home/user/wt-diff-dl/gate/ref'; W = '/home/user/wt-diff-dl/r3spk/ref4'; sys.path[:0] = [E + '/scripts', E]
import ear, faults as F, jax
from norm import norm
PQ = sys.argv[1]; S = [s['id'] for s in json.load(open(E + '/sentences.json'))]; HALF = sorted(S[1::5] + S[3::5])[:24][::2]; SP = 'aew ljm lnh'.split(); FT = [f for f in F.FAULTS if f not in ('noise20', 'slow')]
os.makedirs(W, exist_ok=True); P, Z = ear.models(); run = jax.jit(lambda y: ear.wavlm.apply(P, y, 9)); V = {l: (np.asarray(Z[f'm{l}']), np.asarray(Z[f'V{l}'])) for l in (6, 9)}
def rows(s, ids): return {i: sf.read(io.BytesIO(r['audio']['bytes'])) for r in pq.read_table(f'{PQ}/{s}.parquet').to_pylist() for i in [r['file'][:-4].split('-')[-1]] if i in ids}
def p7(x, fs, seed): y, m = ear.pad(norm(x, fs, seed)); h = np.asarray(run(y))[7][m > 0]; return np.concatenate([h.mean(0), h.std(0)])
D = {s: dict(np.load(f'{G}/feat/{s}.npz')) for s in SP}; bad = []
for s in SP:
    c = f'{W}/faults-{s}.npz'
    if not os.path.exists(c): X = rows(s, HALF); np.savez(c, **{f: np.array([p7(getattr(F, f)(norm(*X[i], 0, floor=False).astype(np.float64), np.random.default_rng(zlib.crc32((f + i).encode()))), 16000, zlib.crc32((f'real-{s}+{f}' + i).encode())) for i in HALF if i in X]) for f in FT}); print(s, flush=True)
    bad += [v for v in np.load(c).values()]
def ridge(R, M, lam=.3):  # makeref_nobdl.py
    A = np.concatenate(R + M); w = np.concatenate([np.full(len(r), 1 / len(R) / len(r)) for r in R] + [np.full(len(m), 1 / len(M) / len(m)) for m in M]); y = np.r_[-np.ones(sum(map(len, R))), np.ones(sum(map(len, M)))]
    c = np.concatenate(R); mu, sd = c.mean(0), c.std(0) + 1e-4; Q = (A - mu) / sd; w = w / w.sum(); m = w @ Q; ym = w @ y; q = np.sqrt(w)[:, None]; B = (Q - m) * q; K = B @ B.T; a = np.linalg.solve(K + lam * np.trace(K) / len(K) * np.eye(len(K)), (y - ym) * q[:, 0]); v = B.T @ a
    return lambda x: ((x - mu) / sd - m) @ v + ym
rng = np.random.default_rng(0); o = {k: np.asarray(Z[k]) for k in ('m6', 'V6', 'm9', 'V9')}
for l in (6, 9): X = np.concatenate([D[s][f'f{l}'] for s in SP]).astype(np.float32); X = X[rng.choice(len(X), min(9000, len(X)), False)]; s = np.abs(X).max(0) / 127; o[f's{l}'] = s.astype(np.float32); o[f'b{l}'] = np.round(X / s).astype(np.int8)
f = ridge([D[s]['p7'] for s in SP], bad); b = f(np.zeros((1, 1536)))[0]; o['w'] = (f(np.eye(1536)) - b).astype(np.float32); o['b'] = np.float32(b); np.savez_compressed(H + '/ear-ref-none4.npz', **o)
R = {k: jax.numpy.asarray(v, jax.numpy.float32) for k, v in o.items()}
for l in (6, 9): R[f'b{l}'] = R[f'b{l}'] * R[f's{l}']
C = json.load(open(E + '/results/calibration.json')); raw = jax.jit(ear.raw); O = {}
for n in ('real-ahw', 'real-eey', 'real-jmk', 'man-now', 'woman-now'):
    ids = {k.split('/')[2][:-4] for k in C if k.split('/')[1] == n}; X = rows(n[5:], ids) if n[:4] == 'real' else {i: sf.read(f'{G}/raw-{n[:-4]}/{i}.wav') for i in ids}; O[n] = np.mean([np.asarray(raw(P, R, *ear.pad(norm(*X[i], 1)))) for i in sorted(X)], 0); print(n, len(X), O[n].round(4), flush=True)
z = np.mean([O[n] for n in O if n[:4] == 'real'], 0); u = (O['man-now'] + O['woman-now']) / 2; sc = {k: [round(float(a), 4), round(float(b), 4)] for k, a, b in zip(('near6', 'near9', 'fault7'), z, u)}; sc['utmos'] = json.load(open(E + '/ear-scale.json'))['utmos']; json.dump(sc, open(H + '/ear-scale-none4.json', 'w')); print(sc)
