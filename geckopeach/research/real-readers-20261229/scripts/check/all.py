"""All kinds of faults in the sentences that many VCTK readers say: rhythm, melody, voice, transitions. One value for each reader and measure; our place among them.
  python3 all.py <folder of readers> <who.json> <folder of levels.py (borders)> <our folder> <out.json>
Our sounds also get their borders by laying (from our other person), so that the error of the method is the same as for the readers."""
import json, os, sys, numpy as np, librosa, parselmouth
from multiprocessing import Pool; from scipy.signal import butter, sosfiltfilt, resample_poly
from lay import *
db = lambda v: 10 * np.log10(np.maximum(v, 1e-14)); VOICED = V | set('L R W Y M N NG V DH Z ZH B D G JH'.split())
def one(x, P):
    x = sosfiltfilt(butter(4, 75, 'hp', fs=FS, output='sos'), x) # VCTK has rumble under 60 Hz
    s = parselmouth.Sound(x, FS); y = resample_poly(x, 1, 3); y = y / np.sqrt((y ** 2).mean()); H = 80; M = db(librosa.feature.melspectrogram(y=y.astype(np.float32), sr=16000, n_fft=320, hop_length=H, n_mels=32, fmin=60, fmax=7800, power=2.0)).T; M = np.maximum(M, M.max() - 65); e = db(np.convolve(sosfiltfilt(butter(4, (300, 6000), 'bp', fs=16000, output='sos'), y) ** 2, np.ones(160) / 160, 'same')[::H]); T = np.arange(len(M)) * .005
    a, b = P[0]['t0'], P[-1]['t1']; I = lambda t0, t1: slice(int(t0 / .005), max(int(t1 / .005), int(t0 / .005) + 1)); o = dict(n=len(P), total=b - a)
    q = (e[I(a, b)] < np.quantile(e, .95) - 32); r = 0; pause = 0
    for v in [*q, False]:
        if v: r += 1
        else: pause += r * .005 if r >= 20 else 0; r = 0
    o['pause'] = pause; o['dur'] = [p['t1'] - p['t0'] for p in P]
    f = s.to_pitch_ac(time_step=.005, pitch_floor=60, pitch_ceiling=420, very_accurate=False, octave_jump_cost=.6); t = f.xs(); z = f.selected_array['frequency']; o['f0'] = []; o['move'] = []; o['loud'] = []
    for p in P:
        k = (t >= p['t0']) & (t < p['t1']); g = z[k][z[k] > 0]; ok = p['p'] in V and len(g) >= 4; o['f0'].append(float(np.median(g)) if ok else None); o['move'].append(float(12 * np.log2(np.median(g[-3:]) / np.median(g[:3]))) if ok and len(g) > 8 else None); o['loud'].append(float(np.max(e[I(p['t0'], p['t1'])])) if p['p'] in V else None)
    vz = np.array([any(p['p'] in V and p['t0'] + .015 < u < p['t1'] - .015 for p in P) for u in t]) & (z > 0); o['voicedvowel'] = float(np.mean([(z[(t >= p['t0']) & (t < p['t1'])] > 0).mean() for p in P if p['p'] in V and p['t1'] - p['t0'] > .04])); bands = [(80, 700), (700, 1500), (1500, 2500), (2500, 4000), (4000, 7000)]; G = {j: [] for j in range(5)}
    for j, (lo, hi) in enumerate(bands):
        w = sosfiltfilt(butter(4, (lo, hi), 'bp', fs=16000, output='sos'), y)
        for u, c in zip(t[vz][::2], z[vz][::2]):
            L = int(2 * 16000 / c); m = int(u * 16000); A = w[m - L:m + L]
            if m < L or m + L * 2 > len(w): continue
            best = max(float((A * (B_ := w[m - L + d:m + L + d])).sum() / np.sqrt((A ** 2).sum() * (B_ ** 2).sum() + 1e-12)) for d in range(int(16000 / c * .97), int(16000 / c * 1.03) + 2)); best = np.clip(best, .02, .9999); G[j].append(10 * np.log10(best / (1 - best)))
    o['hnr'] = [G[j] for j in G]
    pp = parselmouth.praat.call(s, 'To PointProcess (periodic, cc)', 70, 420); o['jitter'] = parselmouth.praat.call(pp, 'Get jitter (local)', 0, 0, .0001, .02, 1.3); o['shimmer'] = parselmouth.praat.call([s, pp], 'Get shimmer (local)', 0, 0, .0001, .02, 1.3, 1.6); o['cpps'] = parselmouth.praat.call(parselmouth.praat.call(s, 'To PowerCepstrogram', 60, .005, 5000, 50), 'Get CPPS', 'yes', .02, .0005, 60, 330, .05, 'Parabolic', .001, 0, 'Exponential decay', 'Robust')
    D = np.sqrt(((M[4:] - M[:-4]) ** 2).mean(1)); D = np.r_[[D[0]] * 2, D, [D[-1]] * 2]; edge, mid = [], []
    for p, n in zip(P, P[1:]):
        if n['t0'] - p['t1'] < .02: edge.append(float(D[I(p['t1'] - .015, p['t1'] + .015)].max()))
    for p in P:
        d = p['t1'] - p['t0']
        if d > .07 and p['p'] in VOICED: mid.append(float(np.median(D[I(p['t0'] + .3 * d, p['t1'] - .3 * d)])))
    o['edge'], o['mid'] = edge, mid; m = M[I(a, b)]; m = m - m.mean(0); S = np.abs(np.fft.rfft(m * np.hanning(len(m))[:, None], axis=0)) ** 2; h = np.fft.rfftfreq(len(m), .005); S = S.sum(1); o['mod'] = [float(S[(h >= lo) & (h < hi)].sum()) for lo, hi in ((1, 4), (4, 8), (8, 16), (16, 32), (32, 64))]
    o['mids'] = [(p['p'], M[I(p['t0'] + .3 * (p['t1'] - p['t0']), p['t1'] - .3 * (p['t1'] - p['t0']))].mean(0).round(1).tolist()) for p in P if p['t1'] - p['t0'] > .03]; return o
def job(a):
    n, i, f, P, tmpl = a; x, _ = read(f)
    if tmpl: y, Q = ours(tmpl, i); P = lay(Q, y, x)
    if not good(P, x): print('laying not good', n, i, flush=True); return n, i, None
    try: return n, i, one(x, P)
    except Exception as e: print(n, i, repr(e)); return n, i, None
if __name__ == '__main__':
    rd, who, lev, our, out = sys.argv[1:]; W = json.load(open(who)); J = []
    for s in W:
        if s[0] == 'p':
            for i, P in json.load(open(f'{lev}/{s}.json'))['borders'].items():
                if i[0] == 's': J.append((s, i, f'{rd}/{s}/{i}.flac', P, None))
    ids = sorted({j[1] for j in J})
    for n, t in (('presenthigh', 'airhigh'), ('presentreal', 'airhigh'), ('airhigh', 'presenthigh'), ('airreal', 'presenthigh')): J += [(n, i, f'{our}/{n}/{i}.wav', None, f'{our}/{t}') for i in ids if os.path.exists(f'{our}/{n}/{i}.wav') and os.path.exists(f'{our}/{t}/{i}.wav')]
    R = {}
    with Pool(int(os.environ.get('JOBS', 3))) as p:
        for n, i, o in p.imap_unordered(job, J, chunksize=4):
            if o: R.setdefault(n, {})[i] = o
    json.dump(R, open(out, 'w'))
