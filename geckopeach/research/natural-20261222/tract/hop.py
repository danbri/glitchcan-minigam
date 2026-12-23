"""The copy (whole number of sections) with a frame step of 5, 2.5 or 1.25 ms and a longer FFT, same noise samples, against the engine's tract (render.mjs, version `all`): is the rest a fault of the copy?
  python3 hop.py <js.json> <fit dir/tag> <render dir of all> <out dir> hop[:nfft],... [ids]"""
import glob, os, pickle, sys, numpy as np, soundfile as sf
hop, nf = (int(x) for x in sys.argv[5].split(':')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts')
import re, types, jax, jax.numpy as jnp
import model as M0
src = open(M0.__file__).read(); src = src.replace('NF = 1536', f'NF = {nf}').replace('HOP = 240', f'HOP = {hop}').replace('SEG = 480', f'SEG = {2 * hop}').replace('irfft(Y, 512) / 3', f'irfft(Y, {nf // 3}) / 3').replace('(T + 8) * 80', f'T * {hop // 3} + {nf}').replace('[:, None] * 80 + jnp.arange(512)', f'[:, None] * {hop // 3} + jnp.arange({nf // 3})').replace('out.at[idx].add(y)[80:80 + T * 80]', f'out.at[idx].add(y)[{hop // 3}:{hop // 3} + T * {hop // 3}]')
if nf != 1536:  # the C kernel has its own number of bins
    so = f'/home/user/wt-diff-dl/tract/tract{nf}.so'; c = open(os.path.dirname(M0.__file__) + '/tract.c').read().replace('#define NB 257', f'#define NB {nf // 6 + 1}'); open(so + '.c', 'w').write(c)
    if not os.path.exists(so): assert os.system(f'gcc -O3 -march=native -mprefer-vector-width=512 -ffast-math -fopenmp -shared -fPIC {so}.c -o {so} -lm') == 0
    os.environ['TRACT_SO'] = so; src = src.replace('/home/user/wt-diff-dl/tract.so', so)
M = types.ModuleType('model'); M.__file__ = M0.__file__; exec(compile(src, 'model', 'exec'), M.__dict__); sys.modules['model'] = M
import synth as S, measure as D
R = 480 // hop
def at_frames(x, T): t = jnp.arange(T) / R; i = t.astype(int); f = (t - i).reshape((-1,) + (1,) * (x.ndim - 1)); return x[i] * (1 - f) + x[i + 1] * f
S.at_frames = at_frames
dec0 = S.decode
S.decode = lambda c, cond, P, T: dec0(c, cond, P, T * hop // 240)
S.EQB = jnp.asarray(np.stack([np.cos(np.pi * k * M.__dict__['np'].asarray(S.MEL(np.asarray(M.F)) / S.MEL(8000))) for k in range(1, 7)]), jnp.float32)
F = {}; out = []; ids = sys.argv[6].split(',') if len(sys.argv) > 6 else None; TT = 680 * 240 // hop; PL = S.COM['place']
for f in sorted(glob.glob(sys.argv[2] + '/*.pkl')):
    i = os.path.basename(f)[:-4]
    if ids and i not in ids: continue
    q = pickle.load(open(f, 'rb')); n = int(round(43 * q['G']['length']))
    if n not in F:
        cn = M.Const(f'/home/user/wt-diff-dl/tract/consts/{n}.json')
        def g(P, gci, k, cn=cn, n=n):
            S.COM['place'] = tuple((v + .5) / 43 * n - .5 for v in PL); y = S.synth(cn, 'a', {**P, 'g': {**P['g'], 'length': jnp.asarray(S.inv(1., *S.GL['length'][:2]))}}, gci, TT, k)[0]; S.COM['place'] = PL; return y
        F[n] = (cn, jax.jit(g))
    y = np.asarray(F[n][1](jax.tree.map(jnp.asarray, q['P']), jnp.asarray(q['gci'], jnp.float32), jax.random.PRNGKey(99)))[:int(round(q['dur'] * 16000))]
    os.makedirs(sys.argv[4], exist_ok=True); sf.write(f'{sys.argv[4]}/{i}.wav', np.clip(y, -1, 1), 16000, subtype='FLOAT'); z, _ = sf.read(f'{sys.argv[3]}/{i}.wav')
    X, Z = D.lm(z), D.lm(y); fl = X.max() - 60; X, Z = np.maximum(X, fl), np.maximum(Z, fl); v = X.max(1) > X.max() - 40; e = (Z - X)[v]; out.append([np.sqrt((e ** 2).mean(1)).mean()] + [np.sqrt((e[:, (D.mid >= a) & (D.mid < b)] ** 2).mean()) for a, b in D.GR.values()])
print('hop %.2f ms, FFT %.0f ms, n=%d: distance to the engine tract %.2f dB; by band' % (hop / 48, nf / 48, len(out), np.mean(out, 0)[0]), np.round(np.mean(out, 0)[1:], 2))
