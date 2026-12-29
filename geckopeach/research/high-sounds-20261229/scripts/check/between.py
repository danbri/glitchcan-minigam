"""Does the noise over 7 kHz stay on where it must be silent, does it buzz, does it pop?
  python3 between.py <out.json> <name>=<folder> ...        (teachers: name starts with "teacher"; readers: name starts with "reader": only the beat and the pops)
pause: 7.5-11 kHz in the middle of silences over 40 ms between two sounds; shut: least 10 ms in the 60 ms before the release of T K P after a vowel; tail: 30 to 60 ms after the last sound of a text; dB against the mean power of the vowels (middle value, 95 %)
voiced: 7.5-11 kHz in vowels and L R W Y M N, middle and 95 % of the frames of 10 ms
beat: depth of the loudness of a band over one period of the folds. Many periods of 80 ms are laid on each other by the pitch; the power of the first harmonic of the loudness, less that of white noise in the same places. 0 = steady, 1 = full swing
pops: 2 ms over 7 kHz that are 12 dB over the mean of the 20 ms before and after it, and over -45 dB, not within 25 ms of a stop or a start or end of S Z SH CH JH F TH, for 100 s of sound"""
import glob, json, os, sys, numpy as np, soundfile as sf, parselmouth as pm
from scipy.signal import butter, sosfiltfilt, hilbert
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from sounds import V, OPEN, load, db, HI, B
FS = 48000; BANDS = {'3-7': (3000, 7000), '7.5-11': (7500, 11000)}; BP = {k: butter(5, b, 'bp', fs=FS, output='sos') for k, b in BANDS.items()}; LP = butter(2, 2000, 'lp', fs=FS, output='sos'); rng = np.random.default_rng(1)
def beat(x, p, places):
    O = {}
    for k, s in BP.items():
        for name, y in ((k, x), (k + ' white', rng.normal(size=len(x)))):
            e = sosfiltfilt(LP, sosfiltfilt(s, y) ** 2); D = []
            for t in places:
                f = p.get_value_at_time(t)
                if not f > 60: continue
                n = int(round(max(2, round(.03 * f)) * FS / f)); i = int(t * FS) - n // 2
                if i < 0 or i + n > len(e): continue
                w = e[i:i + n]; q = np.exp(-2j * np.pi * f * np.arange(n) / FS); D.append((abs((w * q).sum() * 2) ** 2, w.sum() ** 2))
            O[name] = D
    return O
def depth(D, W):
    d, w = np.array(D), np.array(W); return float(np.sqrt(max(0, np.median(d[:, 0] / d[:, 1]) - np.median(w[:, 0] / w[:, 1]))))
if __name__ == '__main__':
    J = {}
    for a in sys.argv[2:]:
        n, d = a.split('='); T = n.startswith('teacher'); R = n.startswith('reader'); r = {}; pops, long, E = [], 0, {}
        if R:
            O = {}
            for f in sorted(glob.glob(d + '/*.wav')): x, fs = sf.read(f); O[os.path.basename(f)[:-4]] = dict(x=x, P=[])
        else: O = load(d, 0. if T else .011)
        pause, shut, tail, vo = [], [], [], []
        for i, o in O.items():
            x = o['x']; long += len(x) / FS; p = pm.Sound(x, FS).to_pitch_ac(.005, 75., 15, False, .03, .45, .01, .35, .14, 400.)
            if R: v = p.selected_array['frequency']; l = sosfiltfilt(BP['3-7'], x) ** 2; q = p.selected_array['strength']; places = [t for t, a, b in zip(p.xs(), v, q) if a > 0 and b > .8][::2]
            else: places = [t for q in o['P'] if q['p'] in V and q['t1'] - q['t0'] > .06 for t in np.arange(q['t0'] + .02, q['t1'] - .02, .01)]
            for k, D in beat(x, p, places).items(): E.setdefault(k, []).extend(D)
            if R: continue
            h = db(o['S'][:, HI].sum(1)) - o['r']; P = o['P']; h10 = db(np.convolve(o['S'][:, HI].sum(1), np.ones(5) / 5, 'same')) - o['r']
            for a, b in zip(P, P[1:]):
                if b['t0'] - a['t1'] > .04: pause.append(np.median(h[int((a['t1'] + .012) * 500):int((b['t0'] - .012) * 500)]))
                if b['p'] in 'PTK' and a['p'] in V: s = h10[int((b['t0'] - .04) * 500):int((b['t1']) * 500)]; shut.append(s.min())
            t = P[-1]['t1']; s = h[int((t + .03) * 500):int((t + .06) * 500)]; len(s) and tail.append(np.median(s))
            for q in P:
                if q['p'] in OPEN or q['p'] in 'MN': vo.append(h10[int(q['t0'] * 500):int(q['t1'] * 500):5])
            y = o['S'][:, HI].sum(1); no = np.zeros(len(y), bool)
            for q in P:
                if q['p'] in 'S Z SH ZH CH JH F V TH DH T K P B D G HH'.split(): no[max(0, int(q['t0'] * 500) - 12):int(q['t1'] * 500) + 13] = True
            for k in range(12, len(y) - 12):
                if not no[k] and db(y[k]) - o['r'] > -45 and y[k] >= y[k - 6:k + 7].max() and y[k] > 16 * (y[k - 10:k - 3].mean() + y[k + 4:k + 11].mean()) / 2: pops.append((i, round(k / 500, 2), round(db(y[k]) - o['r'])))
        f = lambda v: [len(v), round(float(np.median(v)), 1), round(float(np.quantile(v, .95)), 1)] if len(v) else None
        r = dict(pause=f(pause), shut=f(shut), tail=f(tail), voiced=f(np.concatenate(vo)) if vo else None, beat={k: round(depth(E[k], E[k + ' white']), 2) for k in BANDS}, pops=round(100 * len(pops) / long, 1), places=pops[:6]); J[n] = r; print(n, json.dumps(r), flush=True)
    json.dump(J, open(sys.argv[1], 'w'), indent=1)
