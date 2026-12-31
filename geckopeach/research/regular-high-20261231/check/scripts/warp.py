"""The wander of the woman (`drift`) on recordings of real women, for the opinion programs.   python3 warp.py <out folder> name=<glob> ...      -> <out>/own/1, <out>/wander/1, <out>/room/1; six sentences of each reader
The same numbers as in the engine: AR 0.9, 0.85 % x size, size up to 3 in weak voice, the lateness fades with 0.92 for each period. The sound is only moved in time (at most about 0.5 ms). room: 0.2 s, tail 15 dB down (folds.py)."""
import glob, os, sys, numpy as np, soundfile as sf, parselmouth; from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import folds
out = sys.argv[1]; Z = []
for a in sys.argv[2:]:
    n, g = a.split('=', 1); F = sorted(glob.glob(g)); F = [F[int(i)] for i in np.linspace(0, len(F) - 1, 6)]
    for k, f in enumerate(F):
        x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; q = np.gcd(16000, fs); x = resample_poly(x, 16000 // q, fs // q) if fs != 16000 else x; x = x[:16000 * 9]; x = x / np.abs(x).max() * .5; p = parselmouth.Sound(x, 16000).to_pitch_ac(time_step=.005, pitch_floor=110, pitch_ceiling=420); t, h = p.xs(), p.selected_array['frequency']; r = np.random.default_rng(k + 5); lv = 10 * np.log10(np.convolve(x ** 2, np.ones(320) / 320, 'same') + 1e-9); top = np.percentile(np.interp(t[h > 0], np.arange(len(x)) / 16000, lv), 90); s = late = 0.; T, D = [0.], [0.]; at = t[0]
        while at < t[-1]:
            v = np.interp(at, t, h > 0) > .99; P = 1 / max(80, h[min(len(h) - 1, int((at - t[0]) / .005))] or 200); s = .9 * s + (1 - .81) ** .5 * r.normal(); size = min(10 ** (max(0, top - lv[min(len(x) - 1, int(at * 16000))] - 2) / 20), 3); late = .92 * late + (P * np.clip(.85 * size * s, -12, 12) / 100 if v else 0); at += P; T.append(at); D.append(late)
        y = np.interp(np.arange(len(x)) / 16000 - np.interp(np.arange(len(x)) / 16000, T, D), np.arange(4 * len(x)) / 64000, resample_poly(x, 4, 1)); z = folds.change(x, 'room15', k); Z.append(1000 * np.std(D))
        for d, v in (('own', x), ('wander', y), ('room', z)): os.makedirs(f'{out}/{d}/1', exist_ok=True); sf.write(f'{out}/{d}/1/{n}-{k}.wav', v / max(1, np.abs(v).max() / .95), 16000, subtype='PCM_16')
print('lateness, ms (spread):', np.round(np.mean(Z), 3))
