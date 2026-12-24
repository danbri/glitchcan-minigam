"""How peaked is the voice inside a period, by band: energy in 5 parts of the period (from closure to closure) and the peak over the rms of the band, ours minus the man, dB, V, recorded times.   python3 peaks.py <rec folder> <name> ...
Also the slope of the phase over the harmonics (group delay by band against the man, ms)."""
import sys, os, glob, pickle, numpy as np, soundfile as sf; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_ + '/../r3net', H_ + '/../ctrl']
from scipy.signal import butter, sosfiltfilt, resample_poly
D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb')); VO = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW L R W Y M N NG'.split()); B = [(70, 400), (400, 1000), (1000, 2500), (2500, 4500), (4500, 7500)]; P5 = np.array([0, .1, .3, .6, .9, 1.])
def an(x, d):
    g, v = d['gci'], d['vo']; T0 = np.array([a[1][0] for a in d['al']]); P = [a[0] for a in d['al']]; o = []; Y = [np.interp(np.arange(len(x) * 4) / 4, np.arange(len(x)), 0 * x) for _ in ()]; X = [resample_poly(sosfiltfilt(butter(4, (lo, hi), 'band', fs=16000, output='sos'), x), 4, 1) for lo, hi in B]; w = np.array([1, 4, 6, 4, 1]) / 16; q = (np.arange(128) + .5) / 128
    for k in range(2, len(g) - 4):
        if v[k - 2:k + 4].min() <= 0 or P[max(0, np.searchsorted(T0, g[k], side='right') - 1)] not in VO or np.abs(np.diff(np.log(np.diff(g[k - 2:k + 4])))).max() > .06 or g[k + 3] * 64000 + 2 > len(X[0]): continue
        r = []
        for s in X:
            f = np.array([np.interp((g[j] + (g[j + 1] - g[j]) * q) * 64000, np.arange(len(s)), s) for j in range(k - 2, k + 3)]); m = w @ f; e = (f ** 2).mean(0); t = e.mean() + 1e-12; r += [10 * np.log10(e[(q >= a) & (q < b)].mean() / t + 1e-3) for a, b in zip(P5[:-1], P5[1:])] + [10 * np.log10((m ** 2).max() / ((m ** 2).mean() + 1e-12) + 1e-3)]
        o.append(np.r_[k, r])
    return np.array(o)
R = sys.argv[1]; M = {os.path.basename(p)[:-4]: an(sf.read(p)[0].astype(float), D[os.path.basename(p)[:-4]]) for p in sorted(glob.glob(R + '/man/*.wav'))}; f = lambda v: ' '.join('%+5.1f(%.1f)' % q for q in zip(v.mean(0), v.std(0, ddof=1) / len(v) ** .5))
print('%-8s %-12s' % ('', 'Hz'), ' '.join('%10s' % s for s in ('0-.1', '.1-.3', '.3-.6', '.6-.9', '.9-1', 'peak/rms'))); z = np.array([m[:, 1:].mean(0) for m in M.values()]); [print('%-8s %-12s' % ('man', '%d-%d' % b), f(z[:, 6 * j:6 * j + 6])) for j, b in enumerate(B)]
for n in sys.argv[2:]:
    z = np.array([(an(np.pad(sf.read(f'{R}/{n}/{i}.wav')[0].astype(float), (0, 800))[:len(D[i]['x'])], D[i])[:, 1:] - m[:, 1:]).mean(0) for i, m in M.items()]); [print('%-8s %-12s' % (n, '%d-%d' % b), f(z[:, 6 * j:6 * j + 6])) for j, b in enumerate(B)]
