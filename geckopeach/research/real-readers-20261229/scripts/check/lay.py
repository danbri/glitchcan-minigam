"""Own program of the check: the borders of our sounds taken over to a reader. MFCC (13, no level) and their change, 16 kHz, 5 ms; DTW with a band of 25 % and a cost for each step that is not straight."""
import glob, json, os, numpy as np, soundfile as sf, librosa
FS = 48000; V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); OPEN = V | set('L R W Y'.split())
def read(f):
    x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; return (x if fs == FS else librosa.resample(x, orig_sr=fs, target_sr=FS)), fs
def feats(x):
    y = librosa.resample(x.astype(np.float32), orig_sr=FS, target_sr=16000); y = y / (np.abs(y).max() + 1e-9) + 1e-4 * np.random.default_rng(1).standard_normal(len(y)).astype(np.float32)
    m = librosa.feature.mfcc(y=y, sr=16000, n_mfcc=13, n_fft=400, hop_length=80, n_mels=40, fmax=7000); m = (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-6); m[0] *= 1.5; return np.r_[m, 1.5 * librosa.feature.delta(m, width=5)]
def lay(P, x, y):
    a, b = feats(x), feats(y); _, w = librosa.sequence.dtw(a, b, metric='euclidean', step_sizes_sigma=np.array([[1, 1], [1, 2], [2, 1], [1, 3], [3, 1]]), weights_mul=np.array([1., 1.6, 1.6, 2.4, 2.4])); w = w[::-1] * .005
    f = lambda t: float(np.interp(t, w[:, 0], w[:, 1])); return [dict(p=q['p'], t0=f(q['t0']), t1=f(q['t1'])) for q in P]
def ours(d, i, late=.011): return read(f'{d}/{i}.wav')[0], [dict(p=q['p'], t0=q['t0'] + late, t1=q['t1'] + late) for q in json.load(open(f'{d}/{i}.json'))]
def readers(rd, who): return {s: {os.path.basename(f).rsplit('.', 1)[0]: f for f in sorted(glob.glob(f'{rd}/{s}/*.*')) if f.endswith(('flac', 'wav'))} for s in who}
def kinds(P, n):
    p = P[n]['p']; nx = P[n + 1]['p'] if n + 1 < len(P) and P[n + 1]['t0'] - P[n]['t1'] < .03 else '_'; return ['V:'] if p in V else [p + ('+' if nx in OPEN else '-')] if p in 'PTKD' else [p]
