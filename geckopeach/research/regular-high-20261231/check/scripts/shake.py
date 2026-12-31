"""How far `drift` moves the pitch.   python3 shake.py <folder s> <present> <new> <noise>      pitch of new minus present, steps of 5 ms, cents; by loudness (dB under the loud part of the sentence); speed: how often each second the difference crosses zero, / 2"""
import glob, os, sys, numpy as np, soundfile as sf, parselmouth
d, a, b, s = sys.argv[1:]; O = []; Z = [0, 0]
def one(f): x, fs = sf.read(f); q = parselmouth.Sound(x, fs).to_pitch_ac(time_step=.005, pitch_floor=110, pitch_ceiling=450, octave_jump_cost=.6); e = 10 * np.log10(np.convolve(x ** 2, np.ones(480) / 480, 'same') + 1e-9); return q.selected_array['frequency'], np.interp(q.xs(), np.arange(len(x)) / fs, e)
for f in sorted(glob.glob(f'{d}/{a}/{s}/*.wav')):
    (h, e), (g, _) = one(f), one(f'{d}/{b}/{s}/{os.path.basename(f)}'); n = min(len(h), len(g)); on = (h[:n] > 0) & (g[:n] > 0); c = np.where(on, 1200 * np.log2(np.maximum(g[:n], 1) / np.maximum(h[:n], 1)), 0); on &= abs(c) < 400; e = e[:n] - np.percentile(e[:n][on], 90); O += list(zip(c[on], e[on])); k = np.flatnonzero(on[1:] & on[:-1]); Z[0] += (c[k] * c[k + 1] < 0).sum(); Z[1] += len(k) * .005
O = np.array(O); print('speed %.1f Hz' % (Z[0] / Z[1] / 2))
for lo, hi in ((-99, 99), (-4, 99), (-8, -4), (-14, -8), (-24, -14)): v = O[(O[:, 1] > lo) & (O[:, 1] <= hi), 0]; print(lo, hi, len(v), 'root mean square %.0f cents, 90 %% under %.0f, most %.0f' % (np.sqrt((v ** 2).mean()), np.percentile(abs(v), 90), abs(v).max()))
