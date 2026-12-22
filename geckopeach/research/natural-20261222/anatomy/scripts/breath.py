"""breath.py <out.json> <audio files or a folder>: finds audible inhalations in pauses and measures them, the breath groups, and level and pitch in a group.
Breath: 0.12 to 1.0 s without voice inside a pause of 0.25 s or more, 6 dB over the floor of the recording, 12 dB or more under the speech, with a
level dip of 4 dB on both sides (this separates it from fricatives). Levels are for 150 Hz to 7.6 kHz, relative to the RMS of the voiced frames."""
import sys, json, glob, os
import numpy as np, soundfile as sf, parselmouth
from scipy.signal import butter, sosfiltfilt, resample_poly
FS = 16000; H = 160; db = lambda x: 10 * np.log10(np.maximum(x, 1e-14)); BANDS = [(150, 500), (500, 1000), (1000, 1500), (1500, 2000), (2000, 3000), (3000, 4000), (4000, 5500), (5500, 7600)]
def runs(m):
    d = np.diff(np.r_[0, m.astype(int), 0]); return list(zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)))
def load(f):
    x, fs = sf.read(f, dtype='float64'); x = x if x.ndim == 1 else x[:, 0]
    if fs != FS: from math import gcd; g = gcd(fs, FS); x = resample_poly(x, FS // g, fs // g)
    return sosfiltfilt(butter(4, 150, 'highpass', fs=FS, output='sos'), x)
def measure(f):
    x = load(f); n = len(x) // H; e = db(np.array([np.mean(x[max(0, i * H - 80):i * H + 240] ** 2) for i in range(n)])); es = np.convolve(e, np.ones(3) / 3, 'same')
    p = parselmouth.Sound(x, FS).to_pitch_ac(0.01, 60, 15, False, 0.03, 0.45, 0.01, 0.35, 0.14, 350); f0 = np.array([p.get_value_at_time((i + .5) * .01) or 0 for i in range(n)]); f0 = np.nan_to_num(f0); top = np.percentile(e, 95)
    v = (f0 > 0) & (e > top - 25); v = np.isin(np.arange(n), np.concatenate([np.arange(a, b) for a, b in runs(v) if b - a >= 4] or [[]])); sp = db(np.mean(10 ** (e[v] / 10))); floor = np.percentile(e, 2)
    B, P = [], []
    for a, b in runs(~v):
        if a == 0 or b == n or b - a < 25: continue
        # quiet part of the gap: under speech - 12 dB (frication at the edges is louder)
        q = [r for r in runs(es[a:b] < sp - 12) if r[1] - r[0] >= 20]
        if not q: continue
        q = max(q, key=lambda r: r[1] - r[0]); a0, b0 = a + q[0], a + q[1]; P.append((a0 * .01, b0 * .01))
        best = None
        for th in np.arange(sp - 14, floor + 5, -1.5):
            for c, d in runs(es[a0:b0] > th):
                if 12 <= d - c <= 100:
                    c, d = a0 + c, a0 + d; m = db(np.mean(10 ** (e[c:d] / 10))); l, r = es[max(a0, c - 15):c], es[d:min(b0, d + 15)]
                    if len(l) >= 2 and len(r) >= 2 and l.min() < m - 4 and r.min() < m - 4 and m > floor + 6: best = (c, d, m)
        if best:
            c, d, m = best; w = x[c * H:d * H]; S = np.abs(np.fft.rfft(w * np.hanning(len(w)))) ** 2; q_ = np.fft.rfftfreq(len(w), 1 / FS); T = S[(q_ > 150) & (q_ < 7600)].sum()
            B.append(dict(t0=c * .01, t1=d * .01, lev=m - sp, peak=float(es[c:d].max() - sp), floor=floor - sp, pause=(b0 - a0) * .01, before=(c - a0) * .01, after=(b0 - d) * .01, sp=[float(db(S[(q_ >= i) & (q_ < j)].sum() / T)) for i, j in BANDS]))
    G = [] # breath groups: speech between two breaths
    for u, w in zip(B[:-1], B[1:]):
        i = np.arange(round(u['t1'] * 100), round(w['t0'] * 100)); i = i[v[i]]; k = len(i) // 3
        if k >= 20: L = lambda j: float(np.percentile(e[j], 75)); F = lambda j: float(12 * np.log2(np.median(f0[j]))); G.append(dict(dur=w['t0'] - u['t1'], fall=L(i[:k]) - L(i[-k:]), f0fall=F(i[:k]) - F(i[-k:])))
    return dict(file=os.path.basename(f), dur=n * .01, voiced=float(v.mean()), speech=float(sp), breaths=B, pauses=P, groups=G)
if __name__ == '__main__':
    F = sorted(glob.glob(sys.argv[2] + '/*.flac') + glob.glob(sys.argv[2] + '/*.wav')) if os.path.isdir(sys.argv[2]) else sys.argv[2:]; R = [measure(f) for f in F]; json.dump(R, open(sys.argv[1], 'w'))
    B = [b for r in R for b in r['breaths']]; G = [g for r in R for g in r['groups']]; sec = sum(r['dur'] for r in R); q = lambda a: '%.2f (%.2f to %.2f)' % tuple(np.percentile(a, [50, 25, 75]))
    print(len(R), 'files', round(sec), 's', len(B), 'breaths', sum(len(r['pauses']) for r in R), 'pauses')
    if B:
        for k in ('lev', 'peak', 'floor', 'pause', 'before', 'after'): print(k, q([b[k] for b in B]))
        print('dur', q([b['t1'] - b['t0'] for b in B])); print('spectrum dB', np.round(np.median([b['sp'] for b in B], 0), 1))
    if G: [print('group', k, q([g[k] for g in G])) for k in ('dur', 'fall', 'f0fall')]
