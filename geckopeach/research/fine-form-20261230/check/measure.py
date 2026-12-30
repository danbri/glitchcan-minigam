"""Numbers of the check (../README.md, 11.2), from the sound.   python3 measure.py <out.pkl> readers|<woman|man>=<folder> ...     readers=<folder of flac>: the polarity comes from the sound. Adds what is missing.
One file: rows (real.py), deep (cepstrum, depths), hnr (dB), rough (share of the voiced frames under 5 dB), tremble (changes of the pitch between about 3 and 12 Hz in voiced pieces of 0.25 s or more, cents), bands (level in the voiced frames, dB, 0-3.5, 3.5-5.5, 5.5-7.5, 7.5-11 kHz, sound at -23 dB)."""
import glob, os, pickle, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../learned', H + '/../scripts']; os.environ['JAX_PLATFORMS'] = 'cpu'
import compare as Q, real as R, numpy as np, soundfile as sf, parselmouth; from multiprocessing import Pool; from scipy.signal import savgol_filter, resample_poly
def more(f):
    x, fs = sf.read(f); x = x / np.sqrt((x ** 2).mean()) * .05; s = parselmouth.Sound(resample_poly(x, 1, fs // 16000) if fs > 16000 else x, 16000); F = s.to_pitch_ac(time_step=.005, pitch_floor=60, pitch_ceiling=450).selected_array['frequency']; med = np.median(F[F > 0]); p = s.to_pitch_ac(time_step=.005, pitch_floor=max(60, med * .55), pitch_ceiling=min(500, med * 2), voicing_threshold=.35); F, t = p.selected_array['frequency'], p.xs(); h = s.to_harmonicity_cc(time_step=.01, minimum_pitch=max(60, med * .55), periods_per_window=3.); h = np.interp(t, h.xs(), h.values[0])
    e = np.convolve(x ** 2, np.ones(int(.03 * fs)) / int(.03 * fs), 'same')[np.clip((t * fs).astype(int), 0, len(x) - 1)]; e = 10 * np.log10(e + 1e-12); on = (F > 0) & (e > np.percentile(e, 95) - 25); v = on & (h > -100); T = []
    g = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0]))
    for a, b in zip(g[::2], g[1::2]):
        if b - a < 50: continue
        c = 1200 * np.log2(F[a:b]); j = np.r_[0, np.flatnonzero(np.abs(np.diff(c)) > 100) + 1, len(c)]
        for k, l in zip(j[:-1], j[1:]):
            if l - k >= 50: d = np.convolve(c[k:l], np.ones(8) / 8, 'same') - savgol_filter(c[k:l], 49, 2); T.append(d[8:-8])
    i = (t[v] * fs).astype(int); n = 1024; i = i[(i > n) & (i < len(x) - n)][::2]; W = np.abs(np.fft.rfft(np.stack([x[k - n // 2:k + n // 2] for k in i]) * np.hanning(n), axis=1)) ** 2; f_ = np.fft.rfftfreq(n, 1 / fs); W = W.mean(0)
    return dict(hnr=h[v], tremble=np.concatenate(T) if T else np.zeros(0), bands=[float(10 * np.log10(W[(f_ >= a) & (f_ < b)].sum() + 1e-12)) if b <= fs / 2 else np.nan for a, b in ((0, 3500), (3500, 5500), (5500, 7500), (7500, 11000))])
def job(a): return Q.f(a) + (more(a[0]),)
if __name__ == '__main__':
    out = sys.argv[1]; O = pickle.load(open(out, 'rb')) if os.path.exists(out) else {}
    with Pool(int(os.environ.get('JOBS', 1))) as pool:
        for a in sys.argv[2:]:
            sex, d = a.split('='); F = sorted(glob.glob(d + '/*.wav') + glob.glob(d + '/*.flac')); n = 'readers' if sex == 'readers' else os.path.basename(d); o = O.setdefault(n, {}); F = [f for f in F if f not in o]
            if sex == 'readers':
                by = {}; [by.setdefault(os.path.basename(f).split('_')[0], []).append(f) for f in F]; J = []
                for w, G in by.items(): s = np.sign(sum(pool.map(Q.sign, G[:3])) + .1); J += [(f, s) for f in G]
            else: J = [(f, 1) for f in F]
            for r in pool.imap_unordered(job, J, chunksize=2): o[r[0]] = r[1:]
            pickle.dump(O, open(out + '.t', 'wb')); os.replace(out + '.t', out); print(n, len(o), flush=True)
