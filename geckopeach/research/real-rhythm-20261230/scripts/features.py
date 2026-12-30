"""Pitch, loudness and spectrum of each sound for each kind of borders.   python3 features.py <jobs.json> <borders.json> <phrases.json> <out.pkl>    JOBS = processes
{ person: { id: { wordpause: [[seconds of quiet at the end of word k, comma or not]], start, end, <borders>: { dur, f0, move, mel } } } }"""
import json, os, pickle, sys, numpy as np, librosa, parselmouth; from multiprocessing import Pool; from scipy.signal import butter, sosfiltfilt, resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../real-readers-20261229/scripts/check'); from lay import read, FS, V
def runs(q):
    e = np.flatnonzero(np.diff(np.r_[False, q, False])).reshape(-1, 2); return e
def one(a):
    n, i, f, *_ = a; b = {m: P and [[max(u, 0), max(v, 0)] for u, v in P] for m, P in B[n][i].items()}
    if not b.get('ps'): return n, i, None
    x, _ = read(f); x = sosfiltfilt(butter(4, 75, 'hp', fs=FS, output='sos'), x); y = resample_poly(x, 1, 3); y /= np.sqrt((y ** 2).mean())
    M = 10 * np.log10(np.maximum(librosa.feature.melspectrogram(y=y.astype(np.float32), sr=16000, n_fft=320, hop_length=80, n_mels=32, fmin=60, fmax=7800, power=2.0), 1e-14)).T; M = np.maximum(M, M.max() - 65)
    e = 10 * np.log10(np.convolve(sosfiltfilt(butter(4, (300, 6000), 'bp', fs=16000, output='sos'), y) ** 2, np.ones(160) / 160, 'same')[::80] + 1e-14)
    p = parselmouth.Sound(x, FS).to_pitch_ac(time_step=.005, pitch_floor=60, pitch_ceiling=420, octave_jump_cost=.6); t, z = p.xs(), p.selected_array['frequency']; S = [q for c in PH[i] for w in c['words'] for q in w['phones']]; o = {}
    P = b['ps']; Q = e < np.quantile(e[int(P[0][0] / .005):int(P[-1][1] / .005)], .95) - 32; k = 0; o['wordpause'] = []; W = [(w, u == len(c['words']) - 1, c['end']) for c in PH[i] for u, w in enumerate(c['words'])]
    for j, (w, last, end) in enumerate(W[:-1]): # the longest quiet part from the middle of the last sound of the word to the middle of the first sound of the next
        k += len(w['phones']); c, d = np.mean(P[k - 1]), np.mean(P[k]); r = runs(Q[int(c / .005):int(d / .005) + 1]); o['wordpause'].append([float(max((v[1] - v[0] for v in r), default=0) * .005), int(last)])
    for m, P in b.items():
        if not P: continue
        d = dict(dur=[v - u for u, v in P], f0=[], move=[], mel=[], total=P[-1][1] - P[0][0], voiced=[])
        for (s, _), (u, v) in zip(S, P):
            k = (t >= u) & (t < v); g = z[k][z[k] > 0]; ok = s in V and len(g) >= 4; d['f0'].append(float(np.median(g)) if ok else np.nan); d['voiced'].append(float((z[k] > 0).mean()) if k.any() else 0.); d['move'].append(float(12 * np.log2(np.median(g[-3:]) / np.median(g[:3]))) if ok and len(g) > 8 else np.nan)
            a_, b_ = int((u + .3 * (v - u)) / .005), int((v - .3 * (v - u)) / .005); d['mel'].append(M[a_:max(b_, a_ + 1)].mean(0).astype(np.float32) if v - u > .03 and s in V and a_ < len(M) else None)
        o[m] = d
    return n, i, o
if __name__ == '__main__':
    J = json.load(open(sys.argv[1])); B = json.load(open(sys.argv[2])); PH = json.load(open(sys.argv[3])); R = {}
    with Pool(int(os.environ.get('JOBS', 2))) as p:
        for n, i, o in p.imap_unordered(one, J, chunksize=8):
            if o: R.setdefault(n, {})[i] = o
    pickle.dump(R, open(sys.argv[4], 'wb'))
