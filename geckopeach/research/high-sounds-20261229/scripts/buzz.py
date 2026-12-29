"""Is the part of the vowels over 7.5 kHz noise or a buzz? The part of its power (7.5 to 11 kHz) that comes again one period later, and how much its loudness beats with the pulses.
  python3 buzz.py <out.json> <name>=<folder of wav and json> ...
wave: middle value of the correlation of the wave with itself one period later (0 = noise, 1 = buzz), the largest in 0.94 to 1.06 periods; so noise alone gives a value over 0 (row "noise": the same places, white noise). beat: the same for the loudness of the band, smoothed to 1 kHz."""
import glob, json, sys, numpy as np, soundfile as sf, parselmouth as pm
from scipy.signal import butter, sosfiltfilt
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); FS = 48000; BP = butter(6, (7500, 11000), 'bp', fs=FS, output='sos'); LP = butter(2, 1000, 'lp', fs=FS, output='sos'); rng = np.random.default_rng(0); O = {}
def corr(a, b): a, b = a - a.mean(), b - b.mean(); return (a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum() + 1e-30)
def one(x, P, late, white):
    p = pm.Sound(x, FS).to_pitch_ac(.005, 75., 15, False, .03, .45, .01, .35, .14, 400.); y = sosfiltfilt(BP, rng.normal(size=len(x)) if white else x); e = sosfiltfilt(LP, y ** 2); W, E = [], []
    for q in P:
        if q['p'] in V and q['t1'] - q['t0'] > .06:
            for t in np.arange(q['t0'] + late + .02, q['t1'] + late - .02, .01):
                f = p.get_value_at_time(t)
                if f > 0: T = FS / f; i, n = int(t * FS), int(1.5 * T); L = range(int(.94 * T), int(1.06 * T) + 1); a = i - n // 2; W.append(max(corr(y[a:a + n], y[a + l:a + l + n]) for l in L)) if a > 0 and a + n + int(1.1 * T) < len(x) else 0; E.append(max(corr(e[a:a + n], e[a + l:a + l + n]) for l in L[::4])) if a > 0 and a + n + int(1.1 * T) < len(x) else 0
    return W, E
for s in sys.argv[2:]:
    n, d = s.split('='); late = 0. if 'heart' in d or 'man' in d.split('/')[-1] else .011
    for white in (False, True) if s == sys.argv[2] else (False,):
        W, E = [], []
        for f in sorted(glob.glob(d + '/*.wav')): w, e = one(sf.read(f)[0], json.load(open(f[:-3] + 'json')), late, white); W += w; E += e
        k = 'noise' if white else n; O[k] = dict(wave=round(float(np.median(W)), 2), beat=round(float(np.median(E)), 2), n=len(W)); print(k, O[k], flush=True)
json.dump(O, open(sys.argv[1], 'w'), indent=0)
