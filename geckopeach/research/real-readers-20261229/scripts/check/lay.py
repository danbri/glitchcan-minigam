"""The borders of our sounds taken over to a reader: DTW on mel bands, after the quiet parts of both sounds are cut."""
import glob, json, os, numpy as np, soundfile as sf, librosa; from scipy.signal import butter, sosfiltfilt
FS = 48000; V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); OPEN = V | set('L R W Y'.split())
def read(f):
    x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; return (x if fs == FS else librosa.resample(x, orig_sr=fs, target_sr=FS)), fs
def feats(x): # 40 mel bands to 7.5 kHz without the mean of each band, and their change, as in real.py of the check before (its borders are nearer than those from 13 cepstral numbers: 8 ms, 14 ms)
    y = librosa.resample(x.astype(np.float32), orig_sr=FS, target_sr=16000); m = np.log(librosa.feature.melspectrogram(y=y, sr=16000, n_fft=400, hop_length=80, n_mels=40, fmin=200, fmax=7500) + 1e-6); m = np.maximum(m, m.max() - 11); return m
def norm(m): m = (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-3); return np.r_[m, 2 * np.diff(m, axis=1, prepend=m[:, :1])]
def quiet(x): # frames of 5 ms with no speech: 300 to 6000 Hz more than 33 dB under the loud frames, 25 ms or longer
    y = sosfiltfilt(butter(4, (300, 6000), 'bp', fs=FS, output='sos'), x); e = 10 * np.log10(np.convolve(y ** 2, np.ones(720) / 720, 'same')[::240] + 1e-12); q = e < np.quantile(e, .95) - 33; r = np.zeros(len(q), bool); i = 0
    while i < len(q):
        j = i
        while j < len(q) and q[j] == q[i]: j += 1
        if q[i] and j - i >= 5: r[i:j] = True
        i = j
    e = np.flatnonzero(np.diff(np.r_[False, ~r, False])).reshape(-1, 2) # a click or a breath of less than 60 ms before the first or after the last word is quiet too
    while len(e) > 1 and e[0, 1] - e[0, 0] < 12 and e[1, 0] - e[0, 1] > 10: r[e[0, 0]:e[0, 1]] = True; e = e[1:]
    while len(e) > 1 and e[-1, 1] - e[-1, 0] < 12 and e[-1, 0] - e[-2, 1] > 10: r[e[-1, 0]:e[-1, 1]] = True; e = e[:-1]
    return r
def keep(x, n): # the frames that the DTW sees: of each quiet part only the first 20 and the last 20 ms
    q = quiet(x)[:n]; q = np.r_[q, np.ones(n - len(q), bool)]; k = np.ones(n, bool); i = 0
    while i < n:
        j = i
        while j < n and q[j] == q[i]: j += 1
        if q[i] and j - i > 8: k[i + (4 if i else 0) * 1:j - (4 if j < n else 0)] = False
        i = j
    return np.flatnonzero(k)
def lay(P, x, y):
    """VCTK files have up to 0.7 s of rumble before the first word. A DTW that may stretch only 3 times puts the first words into it. So quiet parts are cut first."""
    a, b = feats(x), feats(y); i, j = keep(x, a.shape[1]), keep(y, b.shape[1]); _, w = librosa.sequence.dtw(norm(a[:, i]), norm(b[:, j]), metric='euclidean', step_sizes_sigma=np.array([[1, 1], [1, 2], [2, 1], [1, 3], [3, 1]]), weights_mul=np.array([1., 1.5, 1.5, 2.2, 2.2])); w = w[::-1]
    f = lambda t: float(np.interp(t, i[w[:, 0]] * .005, j[w[:, 1]] * .005)); return [dict(p=q['p'], t0=f(q['t0']), t1=f(q['t1'])) for q in P]
def ours(d, i, late=.011): return read(f'{d}/{i}.wav')[0], [dict(p=q['p'], t0=q['t0'] + late, t1=q['t1'] + late) for q in json.load(open(f'{d}/{i}.json'))]
def readers(rd, who): return {s: {os.path.basename(f).rsplit('.', 1)[0]: f for f in sorted(glob.glob(f'{rd}/{s}/*.*')) if f.endswith(('flac', 'wav'))} for s in who}
def kinds(P, n):
    p = P[n]['p']; nx = P[n + 1]['p'] if n + 1 < len(P) and P[n + 1]['t0'] - P[n]['t1'] < .03 else '_'; return ['V:'] if p in V else [p + ('+' if nx in OPEN else '-')] if p in 'PTKD' else [p]
def good(P, y): # is the laying right? The vowels must be loud: not more than 10 % of them 25 dB under their middle (400 to 4000 Hz)
    z = sosfiltfilt(butter(4, (400, 4000), 'bp', fs=FS, output='sos'), y) ** 2; e = np.array([10 * np.log10(z[int(p['t0'] * FS):max(int(p['t1'] * FS), int(p['t0'] * FS) + 48)].mean() + 1e-12) for p in P if p['p'] in V and p['t1'] - p['t0'] > .03]); return len(e) > 1 and np.mean(e < np.median(e) - 22) <= .1
