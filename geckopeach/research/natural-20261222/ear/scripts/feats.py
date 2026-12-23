"""feats.py <work dir>: WavLM base+ features of <work>/norm -> <work>/feat/<system>.npz: ids, pooled mean and SD over the active frames (13 layers, float16) and frames
of layers LAY in PCA space (<work>/pca.npz, fitted on 12 clips of each main system)."""
import glob, os, sys, time, zlib
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1')
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import jax, wavlm; jax.config.update('jax_compilation_cache_dir', os.path.expanduser('~/.cache/geckopeach-ear-jax')); jax.config.update('jax_persistent_cache_min_compile_time_secs', 1)
from norm import norm, pink, LEVEL, FLOOR, frames_db
LAY = (1, 3, 6, 9, 12); DIM = 96; run = jax.jit(wavlm.apply)
def embed(P, x):
    """[13, frames, 768] and the mask of active frames. The clip is filled with the common noise floor up to the next 0.5 s, so few shapes are compiled."""
    n = len(x); m = (n + 7999) // 8000 * 8000; y = np.concatenate([x, pink(m - n, n) * LEVEL * FLOOR]) if m > n else x
    h = np.asarray(run(P, np.asarray(y, np.float32))); k = min(h.shape[1], wavlm.nframes(n)); e = frames_db(y, 320); e = e[np.minimum(np.arange(k), len(e) - 1)]; return h[:, :k], e > np.percentile(e, 95) - 25
if __name__ == '__main__':
    W = sys.argv[1]; P = wavlm.load(W + '/m/wavlm-base-plus-pytorch_model.bin'); L = lambda p: sf.read(p, dtype='float32')[0]; os.makedirs(W + '/feat', exist_ok=True)
    if not os.path.exists(W + '/pca.npz'):
        F = {l: [] for l in LAY}
        for d in sorted(glob.glob(W + '/norm/*')):
            if '+' in d: continue
            for p in sorted(glob.glob(d + '/*.wav'))[:12]:
                h, a = embed(P, L(p))
                for l in LAY: F[l].append(h[l][a][::3])
        o = {}
        for l in LAY: X = np.concatenate(F[l]); m = X.mean(0); w, V = np.linalg.eigh(np.cov((X - m).T)); o[f'm{l}'] = m; o[f'V{l}'] = V[:, ::-1][:, :DIM]; print('pca', l, X.shape, w[::-1][:DIM].sum() / w.sum(), flush=True)
        np.savez(W + '/pca.npz', **o)
    Q = np.load(W + '/pca.npz'); Q = {k: Q[k] for k in Q}
    import json; S = [x['id'] for x in json.load(open(H + '/../sentences.json'))]; HALF = set(sorted(S[1::5] + S[3::5])[:24][::2]); MAIN = ('real', 'man-now', 'man-before', 'woman-now', 'espeak', 'kokoro', 'kitten')
    # all sentences for the main systems, 30 for the older versions, 12 for each fault and cheat, all for the swaps
    use = lambda s, i: s.startswith(('swap-', 'fresh-', 'probe-')) or ((i in HALF) if '+' in s else s.startswith(MAIN) or i in S[::2])
    for d in sorted(glob.glob(W + '/norm/' + (sys.argv[2] if len(sys.argv) > 2 else '*')), key=lambda d: ('+' in d, not os.path.basename(d).startswith(MAIN), d)):
        s = os.path.basename(d); o = f'{W}/feat/{s}.npz'
        if os.path.exists(o): continue
        ids, mu, sd, fr, nf = [], [], [], [], []; t = time.process_time(); dur = 0
        for p in sorted(glob.glob(d + '/*.wav')):
            if not use(s, os.path.basename(p)[:-4]): continue
            x = L(p); h, a = embed(P, x); dur += len(x) / 16000; ids.append(os.path.basename(p)[:-4]); mu.append(h[:, a].mean(1)); sd.append(h[:, a].std(1)); nf.append(a.sum()); fr.append(np.stack([(h[l][a] - Q[f'm{l}']) @ Q[f'V{l}'] for l in LAY]))
        np.savez(o, ids=ids, mu=np.array(mu, np.float16), sd=np.array(sd, np.float16), nf=nf, fr=np.concatenate(fr, 1).astype(np.float16)); print(s, len(ids), 'CPU s per s', round((time.process_time() - t) / dur, 3), flush=True)
