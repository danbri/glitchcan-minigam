"""makeref_nobdl.py <repo> <work dir> <dir with ARCTIC parquet files>: the reference and the scale of ear.py WITHOUT the speaker bdl -> ear-ref-nobdl.npz, ear-scale-nobdl.json.
Same method as material.py, feats.py, makeref.py and evalear.py; the PCA axes stay those of ear-ref.npz (one of 15 systems in their fit was bdl). Rules: controller-20261223/gate/README.md, section 2."""
import glob, io, json, os, subprocess, sys, time, zlib
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1')
import numpy as np, pyarrow.parquet as pq, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); E = H + '/..'; sys.path[:0] = [H, E]
import ear, faults as F, jax
from norm import norm
R, W, PQ = sys.argv[1:4]; S = [s['id'] for s in json.load(open(E + '/sentences.json'))]; HALF = sorted(S[1::5] + S[3::5])[:24][::2]; SP = 'rms aew clb slt ljm lnh'.split(); FT = [f for f in F.FAULTS if f not in ('noise20', 'slow')]
os.makedirs(W + '/feat', exist_ok=True); P, Z = ear.models(); run = jax.jit(lambda y: ear.wavlm.apply(P, y, 9)); V = {l: (np.asarray(Z[f'm{l}']), np.asarray(Z[f'V{l}'])) for l in (6, 9)}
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
clips = lambda n, l: np.split(D[n][f'f{l}'].astype(np.float32), np.cumsum(D[n]['nf'])[:-1])
z0 = np.load(E + '/ear-ref.npz'); o = {k: z0[k] for k in ('m6', 'V6', 'm9', 'V9')}
for l in (6, 9): X = np.concatenate([D[s][f'f{l}'] for s in SP]).astype(np.float32); X = X[rng.choice(len(X), 9000, False)]; s = np.abs(X).max(0) / 127; o[f's{l}'] = s.astype(np.float32); o[f'b{l}'] = np.round(X / s).astype(np.int8)
f = ridge([D[s]['p7'] for s in SP], [D[n]['p7'] for n in D if '+' in n]); b = f(np.zeros((1, 1536)))[0]; o['w'] = (f(np.eye(1536)) - b).astype(np.float32); o['b'] = np.float32(b)
np.savez_compressed(E + '/ear-ref-nobdl.npz', **o)
# the scale: the same clips as for ear-scale.json (results/calibration.json): 0 = ahw, eey, jmk (in no reference), 1 = the live man and woman
C = json.load(open(E + '/results/calibration.json')); _, Q = ear.models('nobdl'); raw = jax.jit(ear.raw); O = {}; T = {}
for n in ('real-ahw', 'real-eey', 'real-jmk', 'man-now', 'woman-now'):
    ids = {k.split('/')[2][:-4] for k in C if k.split('/')[1] == n}
    if n[:4] == 'real': X = {i: sf.read(io.BytesIO(r['audio']['bytes'])) for r in pq.read_table(f'{PQ}/{n[5:]}.parquet').to_pylist() for i in [r['file'][:-4].split('-')[-1]] if i in ids}
    else: X = {i: sf.read(f'{W}/raw-{n[:-4]}/{i}.wav') for i in ids}
    v = [[np.asarray(raw(P, q, *ear.pad(norm(*X[i], 1)))) for q in (Z, Q)] for i in sorted(X)]; O[n] = np.mean(v, 0); print(n, len(v), 'old file', np.round(np.mean([list(C[f'cal/{n}/{i}.wav'].values())[:3] for i in sorted(X)], 0), 4), 'old ref', np.round(O[n][0], 4), 'nobdl', np.round(O[n][1], 4), flush=True)
z = np.mean([O[n][1] for n in O if n[:4] == 'real'], 0); u = (O['man-now'][1] + O['woman-now'][1]) / 2; old = json.load(open(E + '/ear-scale.json'))
sc = {k: [round(float(a), 4), round(float(b), 4)] for k, a, b in zip(('near6', 'near9', 'fault7'), z, u)}; sc['utmos'] = old['utmos']; json.dump(sc, open(E + '/ear-scale-nobdl.json', 'w')); print('old', old, '\nnew', sc)
