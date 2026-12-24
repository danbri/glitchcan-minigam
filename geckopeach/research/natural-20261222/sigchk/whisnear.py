"""Distance to real speech in the encoder of Whisper small.en (recognition training, spectrum input: no relative of HuBERT): mean over the speech frames of the distance to the nearest frame of real speakers.
  python3 whisnear.py <folder> ... [--json out]     reference: 20 recordings each of rms aew ahw jmk slt clb ljm lnh eey (no bdl), 128 main directions. Frames under 25 dB of the 95 % level do not count. Lower is better."""
import sys, os, glob, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from faster_whisper.audio import pad_or_trim
import ctranslate2
A = sys.argv[1:]; out = A[A.index('--json') + 1] if '--json' in A else None; A = A[:A.index('--json')] if out else A; C = '/home/user/wt-diff-dl/sigchk/whisref.npz'; M = WhisperModel('small.en', device='cpu', compute_type='float32', cpu_threads=1)
def enc(p):
    x, fs = sf.read(p); x = resample_poly(x, 1, fs // 16000) if fs != 16000 else x; x = (x - x.mean()).astype(np.float32); x = x * .05 / np.sqrt(np.mean(x ** 2)); f = M.feature_extractor(x)[:, :3000]; n = len(x) // 320; h = np.asarray(M.encode(pad_or_trim(f, 3000)))[0][:n]; e = 10 * np.log10((x[:n * 320].reshape(n, 320) ** 2).mean(1) + 1e-9); return h[e > np.percentile(e, 95) - 25].astype(np.float32)
if not os.path.exists(C):
    H = np.concatenate([enc(p) for s in 'rms aew ahw jmk slt clb ljm lnh eey'.split() for p in sorted(glob.glob(f'/home/user/wt-diff-dl/r3spk/real/{s}/*.wav'))]); m = H.mean(0); s = H.std(0) + 1e-6; Z = (H - m) / s; _, V = np.linalg.eigh(Z.T @ Z); V = V[:, ::-1][:, :128]; np.savez(C, m=m, s=s, V=V.astype(np.float32), Z=(Z @ V).astype(np.float32)); print('reference frames', len(Z))
r = np.load(C); Z = r['Z']; z2 = (Z ** 2).sum(1); J = {}
def one(p): h = (enc(p) - r['m']) / r['s'] @ r['V']; return float(np.sqrt(np.maximum((h ** 2).sum(1)[:, None] + z2[None] - 2 * h @ Z.T, 0).min(1)).mean())
for d in A: J[d.rstrip('/').split('/')[-1]] = o = {os.path.basename(p)[:-4]: one(p) for p in sorted(glob.glob(d + '/*.wav'))}; v = np.array(list(o.values())); print('%-40s n %d  %.3f +- %.3f' % (d[-40:], len(v), v.mean(), v.std(ddof=1) / len(v) ** .5), flush=True)
if out: json.dump(J, open(out, 'w'))
