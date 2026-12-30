"""Measures of ../README.md, section 5, for each file.   NISQA=<weights> python3 judge.py <ref.npz of where-lost> <out.pkl> <name>=<folder> ...    adds what is missing. {name: {id: values}}"""
import glob, os, pickle, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../where-lost-20261230/scripts', H + '/../../../..']
import score as Q, numpy as np, jax, jax.numpy as jnp; from score import load, phys, norm, pink, frames_db, wavlm, LEVEL, FLOOR; from nisqa import Nisqa; from geckopeach.harness import mos; from huggingface_hub import hf_hub_download
def cepstrum(x):
    """peak of the pitch in the cepstrum over a line, dB, windows of 40 ms, voiced and less than 24 dB under the loud voice (woman-folds-20261229/scripts/check/form.py, here 70 to 400 Hz)"""
    w = np.hanning(640); X = np.lib.stride_tricks.sliding_window_view(x, 640)[::160] * w; e = 10 * np.log10((X ** 2).mean(1) + 1e-12); X = X[e > np.percentile(e, 95) - 24]; P = 10 * np.log10(np.abs(np.fft.rfft(X, 2048)) ** 2 + 1e-10)[:, :641]; P = np.c_[P, P[:, -2:0:-1]]; c = 20 * np.log10(np.abs(np.fft.ifft(P, axis=1))[:, :640] + 1e-9); k = np.arange(640) / 10000; r = (k > .001) & (k < .02); m = (k >= 1 / 400) & (k <= 1 / 70); A = np.c_[k, np.ones(640)]; z = c - (A @ np.linalg.lstsq(A[r], c[:, r].T, rcond=None)[0]).T; v = z[:, m].max(1); return float(np.median(v[v > 3]))
if __name__ == '__main__':
    Z, out = np.load(sys.argv[1]), sys.argv[2]; O = pickle.load(open(out, 'rb')) if os.path.exists(out) else {}; W = wavlm.load(hf_hub_download('microsoft/wavlm-base-plus', 'pytorch_model.bin')); f = jax.jit(lambda W, y: wavlm.apply(W, y, 6)[6]); U, N = mos.get('utmos22', 2), Nisqa(os.environ['NISQA']); b = jnp.asarray(Z['wavlm6b']); bb = (b ** 2).sum(1); near = jax.jit(lambda x: jnp.sqrt(jnp.maximum(((x ** 2).sum(1)[:, None] + bb[None] - 2 * x @ b.T).min(1), 0))); FAST = os.environ.get('FAST')
    for a in sys.argv[3:]:
        n, p = a.split('=', 1); o = O.setdefault(n, {})
        for q in sorted(glob.glob(p + '/*.flac') + glob.glob(p + '/*.wav')):
            i = os.path.basename(q).rsplit('.', 1)[0]
            if i in o: continue
            x = load(q); x = x / np.sqrt((x ** 2).mean()) * .05; v = dict(cepstrum=cepstrum(x), **phys(x))
            if not FAST:
                v |= dict(utmos=float(U.score(x)), nisqa=float(N(x))); y = norm(x, 16000, 1); k = wavlm.nframes(len(y)); m = (len(y) + 31999) // 32000 * 32000; h = np.asarray(f(W, jnp.asarray(np.r_[y, pink(m - len(y), len(y)) * LEVEL * FLOOR].astype(np.float32) if m > len(y) else y)))[:k]; e = frames_db(y, 320); e = e[np.minimum(np.arange(k), len(e) - 1)]; h = (h[e > np.percentile(e, 95) - 25] - Z['wavlm6m']) @ Z['wavlm6V']; M = (len(h) + 99) // 100 * 100; v['near'] = 100 * float(np.asarray(near(jnp.asarray(np.pad(h, ((0, M - len(h)), (0, 0))).astype(np.float32))))[:len(h)].mean())
            o[i] = v
        pickle.dump(O, open(out + '.t', 'wb')); os.replace(out + '.t', out); w = list(o.values()); print('%-20s %2d ' % (n, len(o)) + ' '.join('%s %.2f' % (k, np.nanmean([q[k] for q in w])) for k in ('nisqa', 'utmos', 'near', 'cepstrum', 'mod25', 'period', 'strength', 'depth_low', 'depth_mid', 'depth_high', 'depth_top') if k in w[0]), flush=True)
