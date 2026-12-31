"""New faults of the forms from text, 48 kHz: clicks, whistling, and a buzz.   python3 faults48.py <folder with <form>48/<noise>/ and <form>/<noise>/> <form,form>      Kokoro (16 kHz only): give its name too, only the last three numbers are for it.
clicks: steps of 12 dB in 1 ms over 7 kHz, each second (faults.py of learned-correction). jumps: the same over 1 kHz where no stop is near is not known here, so: single samples over 8 times the spread of their 3 ms after a high pass at 4 kHz, each second.
tones over 7 kHz (lines of 100 ms or more), and at 1 to 7 kHz beside the harmonics (pitch by Praat, equal for all forms), each second. deep: depth between the harmonics (dB) at 0.1 to 1, 1 to 2.5, 2.5 to 5 kHz, windows of 4 periods, median, all noises (life.py of correction-other-half; the times from the pitch of Praat)."""
import glob, os, sys, numpy as np, soundfile as sf, parselmouth; from scipy.signal import firwin, fftconvolve, resample_poly; H = os.path.dirname(os.path.abspath(__file__)) + '/../../../'
s = open(H + 'learned-correction-20261230/scripts/faults.py').read(); exec(s[s.index('def lines'):s.index("if sys.argv[1] == 'true'")]); sys.path.insert(0, H + 'correction-other-half-20261230/scripts'); import life
root, forms = sys.argv[1:]; HP = firwin(401, 4000, pass_zero=False, fs=48000)
def pulses(x):
    p = parselmouth.Sound(x.astype(float), 16000).to_pitch_ac(time_step=.005, pitch_floor=60 if male else 110, pitch_ceiling=300 if male else 420); f = p.selected_array['frequency']; t = p.xs(); on = f > 0; g = [t[on][0]]; end = t[on][-1]
    while g[-1] < end: g.append(g[-1] + 1 / np.interp(g[-1], t[on], f[on]))
    return np.array(g), np.array([np.interp(v, t, on.astype(float)) > .99 for v in g], float)
def spikes(x): y = fftconvolve(x, HP, 'same'); m = 144; n = len(y) // m * m; z = y[:n].reshape(-1, m); q = np.sqrt((z ** 2).mean(1)); r = np.sqrt((np.convolve(q ** 2, np.ones(3) / 3, 'same'))); return np.sum((np.abs(z).max(1) > 8 * np.median(np.abs(z), 1) / .6745) & (np.abs(z).max(1) > .02 * np.abs(x).max()) & (r > 0)) / (len(x) / 48000)
print('form | clicks/s | spikes/s | tones/s over 7 kHz | tones/s 1 to 7 kHz | depth, dB: 0.1 to 1, 1 to 2.5, 2.5 to 5 kHz')
for n in forms.split(','):
    male = n[0] != 'w' and n != 'heart'; o = []
    for f in sorted(glob.glob(f'{root}/{n}48/*/*.wav')): x = sf.read(f)[0]; o.append([jumps(x, 48000, 7000), spikes(x), lines(x, 48000, 7000, 16000, .1)])
    T, V, Q = [], [], []
    for f in sorted(glob.glob(f'{root}/{n}/*/*.wav')):
        x = sf.read(f)[0]; g, v = pulses(x); r = life.one(x, g, v); T.append(r['top']); V.append(r['val']); Q.append(lines(x, 16000, 1000, 7000, .06, g[:-1][v[:-1] > 0]) if f.split('/')[-2] in ('9', '10') else np.nan)
    T, V = np.concatenate(T), np.concatenate(V); loud = T.sum(1) > np.median(T.sum(1)) * .1
    print(n, *(['%.3f' % v for v in np.mean(o, 0)] if o else ['-'] * 3), '%.2f' % np.nanmean(Q), '|', *('%.1f' % v for v in np.median(life.db(T[loud]) - life.db(V[loud]), 0)), flush=True)
