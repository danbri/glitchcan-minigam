"""The measures of ../README.md, section 3, for each file.
  python3 score.py ref <folder of readers> <readers.json> <ref.npz>          the reference: main directions and frames of the readers
  python3 score.py run <ref.npz> <out.pkl> <name>=<folder or pattern> ...    out.pkl {name: {id: values}}; a second run adds what is missing
Values: utmos, nisqa, p808; for wavlm6, wavlm9, hubert6: near (distance of each frame to the nearest frame of another reader), n, s, S (sums for the Frechet distance), m (mean of the sentence); the values of phys().
Environment: NISQA, HUBERT = paths of the weights."""
import glob, json, os, pickle, sys; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads=2'); os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ['JAX_PLATFORMS'] = 'cpu'
import numpy as np, soundfile as sf, librosa, parselmouth, jax, jax.numpy as jnp; from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); N = H + '/../../natural-20261222'; sys.path[:0] = [H, N + '/signal', N + '/ear/scripts', N + '/ear', H + '/../../..']
import wavlm, hubert; from norm import norm, frames_db, pink, LEVEL, FLOOR; K = 64; NAMES = ('wavlm6', 'wavlm9', 'hubert6')
jax.config.update('jax_compilation_cache_dir', os.path.expanduser('~/.cache/geckopeach-ear-jax'))
def load(f): x, fs = sf.read(f); x = x.mean(1) if x.ndim > 1 else x; return (x if fs == 16000 else librosa.resample(x, orig_sr=fs, target_sr=16000, res_type='soxr_hq')).astype(np.float64)
class Ears:
    def __init__(s):
        from huggingface_hub import hf_hub_download
        s.W = wavlm.load(hf_hub_download('microsoft/wavlm-base-plus', 'pytorch_model.bin')); s.B = hubert.load(os.environ['HUBERT'], 6)
        def f(W, B, y): h = wavlm.apply(W, y, 9); return jnp.stack([h[6], h[9], hubert.apply(B, y[None], 6)[1][6][0]])
        s.f = jax.jit(f)
    def __call__(s, x):
        y = norm(x, 16000, 1); n = len(y); m = (n + 15999) // 16000 * 16000; k = wavlm.nframes(n); h = np.asarray(s.f(s.W, s.B, jnp.asarray(np.r_[y, pink(m - n, n) * LEVEL * FLOOR].astype(np.float32) if m > n else y)))[:, :k]; e = frames_db(y, 320); e = e[np.minimum(np.arange(k), len(e) - 1)]; return h[:, e > np.percentile(e, 95) - 25]
MEL = librosa.filters.mel(sr=16000, n_fft=512, n_mels=40, fmin=80, fmax=7600, norm=None)
def picture(x): x = np.pad(x, 200); F = np.lib.stride_tricks.sliding_window_view(x, 400)[::160] * np.hanning(400); return 10 * np.log10(np.abs(np.fft.rfft(F, 512)) ** 2 @ MEL.T + 1e-10)
def phys(x):
    """mod: size of the changes of 40 bands at 1-4, 4-10, 10-25, 25-50 Hz (dB); shape: SD of the colour (bands less their mean) over the speech frames; move: change of the colour in 20 ms; fine: difference between neighbouring bands less a smooth curve;
    period, strength: change from pulse to pulse, % and dB (Praat, 3 periods); depth: harmonics over the middle between them, dB, 0.1-1, 1-2, 2-4, 4-7 kHz, windows of 5 periods; pitch: SD, semitones"""
    x = x / np.sqrt((x ** 2).mean() + 1e-12) * .05; x = x + np.random.default_rng(0).standard_normal(len(x)) * .05 * 10 ** (-60 / 20); P = picture(x); e = 10 * np.log10((10 ** (P / 10)).mean(1)); top = np.percentile(e, 95); P = np.maximum(P, top - 45); on = e > top - 25; o = {}
    a, b = np.flatnonzero(on)[[0, -1]]; Q = P[a:b + 1]; Q = Q - Q.mean(0); w = np.hanning(len(Q))[:, None]; A = np.abs(np.fft.rfft(Q * w, axis=0)) ** 2 * 2 / (w ** 2).sum() / len(Q); f = np.fft.rfftfreq(len(Q), .01)
    for lo, hi in ((1, 4), (4, 10), (10, 25), (25, 50.1)): o[f'mod{lo}'] = float(np.sqrt(A[(f >= lo) & (f < hi)].sum(0).mean()))
    C = P - P.mean(1, keepdims=True); o['shape'] = float(C[on].std(0).mean()); q = on[2:] & on[:-2]; o['move'] = float(np.sqrt(((C[2:] - C[:-2])[q] ** 2).mean())); sm = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 2, 'edge'), np.ones(5) / 5, 'valid'), 1, P); o['fine'] = float(np.sqrt(((P - sm)[on] ** 2).mean()))
    s = parselmouth.Sound(x, 16000); p = s.to_pitch_ac(time_step=.01, pitch_floor=60, pitch_ceiling=450); F = p.selected_array['frequency']; med = np.median(F[F > 0]) if (F > 0).any() else 150; p = s.to_pitch_ac(time_step=.01, pitch_floor=max(60, med * .55), pitch_ceiling=min(500, med * 2)); F, T = p.selected_array['frequency'], p.xs(); v = F > 0; o['hz'] = float(np.median(F[v])); o['pitch'] = float((12 * np.log2(F[v])).std())
    c = parselmouth.praat.call; pp = c([s, p], 'To PointProcess (cc)'); o['period'] = 100 * c(pp, 'Get jitter (local)', 0, 0, .0001, .02, 1.3); o['strength'] = c([s, pp], 'Get shimmer (local_dB)', 0, 0, .0001, .02, 1.3, 1.6)
    D = [[] for _ in range(4)]; lv = np.interp(T, (np.arange(len(e)) + .5) * .01, e)
    for t, h, l in zip(T, F, lv):
        if h == 0 or l < top - 15: continue
        n = int(5 * 16000 / h); i = int(t * 16000) - n // 2
        if i < 0 or i + n > len(x): continue
        y = x[i:i + n] * np.hanning(n); g = np.arange(n) / 16000
        for j, (lo, hi) in enumerate(((100, 1000), (1000, 2000), (2000, 4000), (4000, 7000))): k = np.arange(int(np.ceil(lo / h)), int(hi / h)); z = lambda q: (np.abs(np.exp(-2j * np.pi * np.outer(q * h, g)) @ y) ** 2).mean(); D[j].append(10 * np.log10(z(k) / z(k + .5)))
    for j, q in enumerate(('low', 'mid', 'high', 'top')): o['depth_' + q] = float(np.median(D[j])) if D[j] else np.nan
    return o
def ref(folder, rows, out):
    E = Ears(); L = sorted({(q[2], q[3]) for v in json.load(open(rows)).values() for q in v if q[4] == 'ref'}); rng = np.random.default_rng(0); F, who, M = [], [], []
    for k, (r, i) in enumerate(L):
        h = E(load(f'{folder}/{i}.flac')); j = rng.permutation(h.shape[1])[:80]; F.append(h[:, j].astype(np.float16)); M.append(h.mean(1)); who += [int(r)] * len(j)
        if k % 50 == 0: print(k, len(L), flush=True)
    F = np.concatenate(F, 1).astype(np.float32); o = dict(who=np.array(who), ids=np.array([i for _, i in L]))
    for n, h in zip(NAMES, F): m = h.mean(0); w, V = np.linalg.eigh(np.cov((h - m).T)); V = V[:, ::-1][:, :K]; print(n, 'share of the variance in', K, 'directions', round(float(w[::-1][:K].sum() / w.sum()), 3)); o |= {n + 'm': m, n + 'V': V.astype(np.float32), n + 'b': ((h - m) @ V).astype(np.float32), n + 'sd': h.std(0), n + 'mm': ((np.stack(M)[:, NAMES.index(n)] - m) / h.std(0)).astype(np.float32)}
    np.savez(out, **o)
def run(z, out, A):
    from harness import mos; from nisqa import Nisqa
    Z = np.load(z); E = Ears(); U, D, Q = mos.get('utmos22', 3), mos.get('dnsmos-p808', 1), Nisqa(os.environ['NISQA']); O = pickle.load(open(out, 'rb')) if os.path.exists(out) else {}; B = {n: (jnp.asarray(Z[n + 'b']), jnp.asarray((Z[n + 'b'] ** 2).sum(1))) for n in NAMES}; who = jnp.asarray(Z['who'])
    near = jax.jit(lambda x, b, bb, r: jnp.sqrt(jnp.maximum(((x ** 2).sum(1)[:, None] + bb[None] - 2 * x @ b.T + 1e9 * (who == r)[None]).min(1), 0)))
    for a in A:
        n, p = a.split('=', 1); F = sorted(glob.glob(p + '/*.wav') + glob.glob(p + '/*.flac')) if os.path.isdir(p) else sorted(glob.glob(p)); o = O.setdefault(n, {})
        for f in F:
            i = os.path.basename(f).rsplit('.', 1)[0]
            if i in o: continue
            x = load(f); v = dict(utmos=float(U.score(x)), p808=float(D.score(x)) if os.environ.get('P808') else np.nan, nisqa=Q(x / np.sqrt((x ** 2).mean()) * .05), sec=len(x) / 16000, **phys(x)); r = int(i.split('_')[0]) if i.split('_')[0].isdigit() and f.endswith('.flac') and 'readers' in f else -1
            for m, h in zip(NAMES, E(x)): y = (h - Z[m + 'm']) @ Z[m + 'V']; k = len(y); M = (k + 99) // 100 * 100; v |= {m + 'near': float(np.asarray(near(jnp.asarray(np.pad(y, ((0, M - k), (0, 0)))), *B[m], r))[:k].mean()), m + 'n': k, m + 's': y.sum(0), m + 'S': (y.T @ y).astype(np.float32), m + 'm': ((h.mean(0) - Z[m + 'm']) / Z[m + 'sd']).astype(np.float32)}
            o[i] = v
        pickle.dump(O, open(out + '.t', 'wb')); os.replace(out + '.t', out); w = [v for v in o.values()]; print('%-22s %3d ' % (n, len(o)) + ' '.join(f'{k} {np.nanmean([q[k] for q in w]):.3f}' for k in ('utmos', 'nisqa', 'p808', 'wavlm6near', 'wavlm9near', 'hubert6near', 'mod4', 'mod10', 'mod25', 'shape', 'move', 'period', 'depth_low', 'depth_mid', 'depth_high', 'depth_top')), flush=True)
if __name__ == '__main__': ref(*sys.argv[2:]) if sys.argv[1] == 'ref' else run(sys.argv[2], sys.argv[3], sys.argv[4:])
