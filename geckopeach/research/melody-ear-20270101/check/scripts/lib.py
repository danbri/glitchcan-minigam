"""Letter times (wav2vec 2.0 base, forced path through the letters of the text) and pitch (WORLD harvest, voiced by D4C). No PocketSphinx, no Praat."""
import glob, json, os, numpy as np, soundfile as sf, librosa, onnxruntime as ort, pyworld as pw
D = glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--Xenova--wav2vec2-base-960h/snapshots/*/'))[0]; V = json.load(open(D + 'vocab.json')); o = ort.SessionOptions(); o.intra_op_num_threads = 2; net = ort.InferenceSession(D + 'onnx/model_quantized.onnx', o)
REAL = '/home/user/wt-diff-dl/r3spk/real/'; TEN = 'aew ahw bdl jmk rms clb eey ljm lnh slt'.split()
def read(f, fs=16000): x, sr = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; return librosa.resample(x, orig_sr=sr, target_sr=fs, res_type='soxr_hq') if sr != fs else x
def letters(text): return ''.join(c if c.isalpha() or c == "'" else '|' for c in text.upper().replace('-', ' ')).replace('||', '|').strip('|')
def times(x, text):
    """start of each letter, s, and the letters ('|' = between words)"""
    q = net.run(None, {net.get_inputs()[0].name: ((x - x.mean()) / (x.std() + 1e-7)).astype(np.float32)[None]})[0][0]; q = q - np.logaddexp.reduce(q, 1, keepdims=True); s = letters(text); L = [0]
    for c in s: L += [V[c], 0]
    n, m = len(q), len(L); A = np.full((n, m), -1e9); B = np.zeros((n, m), int); A[0, 0] = q[0, L[0]]; A[0, 1] = q[0, L[1]]
    for t in range(1, n):
        for j in range(m):
            k = [j] + ([j - 1] if j else []) + ([j - 2] if j > 1 and L[j] and L[j] != L[j - 2] else []); b = max(k, key=lambda v: A[t - 1, v]); A[t, j] = A[t - 1, b] + q[t, L[j]]; B[t, j] = b
    j = m - 1 if A[-1, -1] > A[-1, -2] else m - 2; P = [j]
    for t in range(n - 1, 0, -1): j = B[t, j]; P.append(j)
    P = np.array(P[::-1]); score = A[-1, P[-1]] / n; return np.array([np.flatnonzero(P == 2 * i + 1).mean() * .02 + .0125 for i in range(len(s))]), s, score
def pitch(x, lo, hi, fs=16000): x = np.ascontiguousarray(x, float); f, t = pw.harvest(x, fs, f0_floor=lo, f0_ceil=hi, frame_period=5); f = pw.stonemask(x, f, t, fs); a = pw.d4c(x, f, t, fs, threshold=.85); v = (f > 0) & (a[:, 1] < .999); e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same'))[np.minimum((t * fs).astype(int), len(x) - 1)]; v &= e > e.max() * 10 ** (-35 / 20); return t, np.where(v, 12 * np.log2(np.maximum(f, 1) / 100), np.nan)
