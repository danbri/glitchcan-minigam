"""Is the sound of a voice rougher than before? Over the vowels: harmonics to noise (Praat, dB), change of the period from pulse to pulse (%), steps of the pitch over 4 semitones in 30 ms; clicks and largest sample (../../live3-20261229/scripts/loud.py); UTMOS22 as a second opinion.
  python3 quality.py <out.json> <folder with one folder of wav and json for each voice> <voices ...>"""
import glob, json, os, sys, numpy as np, soundfile as sf, parselmouth as pm
from parselmouth.praat import call
from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); out, d, *N = sys.argv[1:]; sys.argv = ['loud', '/none', '/dev/null']; sys.path[:0] = [H + '/../../live3-20261229/scripts', H + '/../../../harness']
from loud import clicks; import mos; U = mos.get('utmos22', threads=2); V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); O = json.load(open(out)) if os.path.exists(out) else {}
for n in N:
    h, j, st, cl, u, top, finite = [], [], 0, 0, [], 0., True
    for f in sorted(glob.glob(f'{d}/{n}/*.wav')):
        x, fs = sf.read(f); finite &= bool(np.isfinite(x).all()); cl += clicks(x); top = max(top, float(abs(x).max())); s = pm.Sound(x, fs); hn = s.to_harmonicity_cc(.01, 100., .1, 4.5); pp = call(s, 'To PointProcess (periodic, cc)', 100, 400); p = s.to_pitch_ac(.01, 100., 15, False, .03, .45, .01, .35, .14, 400.).selected_array['frequency']
        for q in json.load(open(f[:-3] + 'json')):
            if q['p'] in V and q['t1'] - q['t0'] > .06:
                a, b = q['t0'] + .011, q['t1'] + .011; v = [hn.get_value(t) for t in np.arange(a, b, .01)]; h += [z for z in v if z is not None and z > -100]; k = call(pp, 'Get jitter (local)', a, b, .0001, .02, 1.3); j += [100 * k] if np.isfinite(k) else []
        with np.errstate(all='ignore'): l = 12 * np.log2(np.where(p > 0, p, np.nan)); g = abs(l[3:] - l[:-3]) > 4; st += int((g[1:] & ~g[:-1]).sum())
        u.append(U.score(resample_poly(x, 1, fs // 16000).astype(np.float32)))
    O[n] = dict(texts=len(u), harmonics=round(float(np.median(h)), 1), jitter=round(float(np.median(j)), 2), steps=st, clicks=cl, largest=round(top, 2), finite=finite, utmos22=round(float(np.mean(u)), 2), utmos_se=round(float(np.std(u) / len(u) ** .5), 2)); print(n, O[n], flush=True); json.dump(O, open(out, 'w'), indent=1)
