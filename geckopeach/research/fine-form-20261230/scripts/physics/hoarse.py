"""How hoarse is a voice?  python3 hoarse.py <out.json> <name>=<folder> ...   Files <reader>_*.flac: one row for each reader, else one row for the name.
hnr: harmonics to noise (Praat, 3 periods), middle value of the voiced frames in dB. rough: share of the voiced frames under 5 dB. breaks: gaps of 20 to 150 ms in the pitch, for each second with a voice. All only where the sound is less than 25 dB under the loud part."""
import collections, glob, json, os, sys, numpy as np, soundfile as sf, parselmouth
from scipy.signal import resample_poly
def one(f):
    x, fs = sf.read(f); x = resample_poly(x, 16000, fs) if fs != 16000 else x; s = parselmouth.Sound(x / np.abs(x).max() * .8, 16000); F = s.to_pitch_ac(time_step=.01, pitch_floor=60, pitch_ceiling=450).selected_array['frequency']; med = np.median(F[F > 0]); p = s.to_pitch_ac(time_step=.01, pitch_floor=max(60, med * .55), pitch_ceiling=min(500, med * 2), voicing_threshold=.35); F, t = p.selected_array['frequency'], p.xs(); h = s.to_harmonicity_cc(time_step=.01, minimum_pitch=max(60, med * .55), periods_per_window=3.); H = np.interp(t, h.xs(), h.values[0]); e = np.convolve(x ** 2, np.ones(480) / 480, 'same')[np.clip((t * 16000).astype(int), 0, len(x) - 1)]; e = 10 * np.log10(e + 1e-12); on = e > np.percentile(e, 95) - 25; v = (F > 0) & on & (H > -100); g = np.flatnonzero(np.diff(np.r_[0, (F > 0).astype(int), 0])); gaps = [b - a for a, b in zip(g[1::2], g[2::2]) if 2 <= b - a <= 15 and on[a:b].mean() > .8]
    return H[v], len(gaps), v.sum() / 100, med
out = sys.argv[1]; O = json.load(open(out)) if os.path.exists(out) else {}
for a in sys.argv[2:]:
    n, d = a.split('=', 1); G = collections.defaultdict(list)
    for f in sorted(glob.glob(d + '/*.flac') + glob.glob(d + '/*.wav')): G[os.path.basename(f).split('_')[0] if f.endswith('flac') else n].append(one(f))
    R = {w: dict(hnr=float(np.median(np.concatenate([q[0] for q in L]))), rough=float(100 * (np.concatenate([q[0] for q in L]) < 5).mean()), breaks=sum(q[1] for q in L) / sum(q[2] for q in L), hz=float(np.median([q[3] for q in L]))) for w, L in G.items()}; O[n] = R
    for k, S in ((('men', lambda r: r['hz'] < 160), ('women', lambda r: r['hz'] >= 160)) if len(R) > 1 else ((n, lambda r: 1),)):
        Q = [r for r in R.values() if S(r)]; print('%-14s %2d ' % (k, len(Q)) + '  '.join('%s %s' % (m, np.percentile([r[m] for r in Q], (10, 50, 90)).round(2).tolist() if len(Q) > 1 else round(Q[0][m], 2)) for m in ('hnr', 'rough', 'breaks', 'hz')), flush=True)
json.dump(O, open(out, 'w'), indent=0)
