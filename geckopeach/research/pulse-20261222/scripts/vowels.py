"""Vowel spectrum to 16 kHz, H1-H2 and harmonics-to-noise of recordings and renders (the same code).
  python3 -I vowels.py prep <out> <vctk dir> <speaker> ...      FLAC of one speaker (<id>_mic2.flac, texts.json) -> 48 kHz WAV, 16 kHz WAV and phone times (needs prep.py)
  python3 -I vowels.py measure <out.json> <label=dir> ...       dir: ref.json (phone times), 48 kHz WAV in wav48/ or in the folder itself
Bands: mean power over the vowels (middle 60 %), dB re the same vowel's 0 to 1 kHz; the median over the vowels of a speaker. A band counts only when it is 6 dB or more over
the speaker's own pauses (quietest 5 % of the frames) in half of the vowels: 'nan' is noise floor. h12: H1-H2; h12c: corrected for F1 and F2 (Iseli and Alwan 2004);
hnr: 0 to 8 kHz; hnrhf: 2 to 5 kHz (Praat cross-correlation, on the 16 kHz sound), as research/men-20261222/scripts/measure.py."""
import json, os, sys, warnings
warnings.filterwarnings('ignore')
os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, resample_poly
BANDS = [(1000, 2000), (2000, 3500), (3500, 5000), (5000, 6500), (6500, 8000), (8000, 10000), (10000, 12000), (12000, 16000)]
NAMES = [f'{a / 1000:g}-{b / 1000:g}' for a, b in BANDS]; db = lambda v: 10 * np.log10(v + 1e-16)
def prep(out, src, spk, mic='mic2'):
    T = json.load(open(f'{src}/{spk}/texts.json')); d = f'{out}/{spk}'; os.makedirs(d + '/wav48', exist_ok=True); it = []
    for i in sorted(T):
        f = f'{src}/{spk}/{i}_{mic}.flac'
        if not os.path.exists(f): continue
        x, fs = sf.read(f, dtype='float64'); assert fs == 48000; x = x - x.mean(); x *= .7 / np.abs(x).max()
        sf.write(f'{d}/wav48/{i}.wav', x, fs, subtype='PCM_24'); sf.write(f'{d}/{i}.wav', resample_poly(x, 1, 3), 16000, subtype='PCM_16'); it.append(dict(id=i, text=T[i]))
    json.dump(it, open(d + '/items.json', 'w'))
def corr(f, Fi, Bi, FS=16000):
    r = np.exp(-np.pi * Bi / FS); wi = 2 * np.pi * Fi / FS; w = 2 * np.pi * f / FS; n = (1 - 2 * r * np.cos(wi) + r * r) ** 2
    return 10 * np.log10(n / ((1 - 2 * r * np.cos(w + wi) + r * r) * (1 - 2 * r * np.cos(w - wi) + r * r)))
bw = lambda f: 50 * (1 + f * f / 6e6)
def measure(d):
    import parselmouth
    n = 960; w = np.hanning(n); fq = np.fft.rfftfreq(n, 1 / 48000); m = [(fq >= a) & (fq < b) for a, b in [(50, 1000)] + BANDS]; V = []; N = []
    for r in json.load(open(d + '/ref.json')):
        f = d + '/wav48/' + r['wav']; x, fs = sf.read(f if os.path.exists(f) else d + '/' + r['wav'], dtype='float64'); assert fs == 48000
        y = resample_poly(x, 1, 3); s = parselmouth.Sound(y, 16000); F = np.lib.stride_tricks.sliding_window_view(x, n)[::480]; P = np.abs(np.fft.rfft(F * w)) ** 2; B = np.stack([P[:, k].sum(1) for k in m], 1); tot = P.sum(1); q = tot <= np.quantile(tot, .05); N.append(B[q].mean(0))
        pit = s.to_pitch_cc(0.005, 75, 15, False, 0.03, 0.45, 0.01, 0.35, 0.14, 500); har = s.to_harmonicity_cc(0.01, 75, 0.1, 1.0); fm = s.to_formant_burg(0.004, 5, 5500, 0.025, 50)
        hb = parselmouth.Sound(sosfiltfilt(butter(4, [2000, 5000], 'bandpass', fs=16000, output='sos'), y), 16000).to_harmonicity_cc(0.01, 75, 0.1, 1.0)
        for p in r['phones']:
            if not (len(p['p']) == 2 and p['p'][0] in 'AEIOU') or p['t1'] - p['t0'] < .05: continue
            du = p['t1'] - p['t0']; a, b = p['t0'] + .2 * du, p['t1'] - .2 * du; k = slice(int(a * 100), max(int(a * 100) + 1, int(b * 100) - 1)); 
            if k.start >= len(B): continue
            ts = np.arange(a, b + 1e-6, .005); f0 = np.nanmedian([pit.get_value_at_time(t) or np.nan for t in ts]); v = dict(p=p['p'], B=B[k].mean(0), hnr=np.median([har.get_value(t) or -200 for t in ts]), hnrhf=np.median([hb.get_value(t) or -200 for t in ts]), f0=f0)
            c = int((a + b) / 2 * 16000)
            if f0 == f0 and c > 320 and c + 320 < len(y):
                S = 20 * np.log10(np.abs(np.fft.rfft(y[c - 320:c + 320] * np.hanning(640), 8192)) + 1e-9); fr = np.arange(len(S)) * 16000 / 8192; ff = [fm.get_value_at_time(j, (a + b) / 2) for j in (1, 2)]
                pk = lambda fc: S[(fr > fc - .15 * f0) & (fr < fc + .15 * f0)].max(); h1, h2 = pk(f0), pk(2 * f0); v['h12'] = h1 - h2
                if not np.isnan(ff).any(): C = lambda f: sum(corr(f, x_, bw(x_)) for x_ in ff); v['h12c'] = h1 - C(f0) - h2 + C(2 * f0)
            V.append(v)
    N = np.median(N, 0); B = np.array([v['B'] for v in V]); ok = np.mean(B > 4 * N, 0) >= .5; R = db(B[:, 1:]) - db(B[:, :1]); o = dict(n=len(V))
    for i, nm in enumerate(NAMES): o[nm] = float(np.median(R[:, i])) if ok[i + 1] else float('nan'); o['ok' + nm] = bool(ok[i + 1])
    for k in ('h12', 'h12c', 'hnr', 'hnrhf', 'f0'): z = np.array([v[k] for v in V if k in v and v[k] == v[k] and v[k] > -100]); o[k] = float(np.median(z)); o['se_' + k] = float(1.253 * z.std() / np.sqrt(len(z)))
    return o
if __name__ == '__main__':
    c, *a = sys.argv[1:]
    if c == 'prep': [prep(a[0], a[1], s) for s in a[2:]]
    else:
        O = json.load(open(a[0])) if os.path.exists(a[0]) else {}; K = NAMES + ['h12', 'h12c', 'hnr', 'hnrhf', 'f0']; print(f"{'':12s}" + ''.join(f'{k:>8s}' for k in K))
        for q in a[1:]:
            l, d = q.split('='); o = O[l] = measure(d); print(f'{l:12s}' + ''.join(f'{o[k]:8.1f}' for k in K), o['n'], flush=True); json.dump(O, open(a[0], 'w'), indent=0)
