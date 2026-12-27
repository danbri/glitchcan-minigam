"""WHERE in the period is the irregular part?  python3 phase.py <folder> ...   (recorded times; instants of data-r.pkl)
Band-passed sound, five periods in line at their instants (no stretching), regular = weighted mean, irregular = 4th difference; energy in 10 parts of the period from closure to closure, % of the sum. Also: is the irregular part a change of size of the pulse? (correlation with the regular part)"""
import sys, os, glob, pickle, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, resample_poly
D = pickle.load(open('/home/user/wt-diff-dl/r3net/data-r.pkl', 'rb')); VO = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW L R W Y M N NG'.split()); BA = [(300, 1000), (1000, 2500), (2500, 4500), (4500, 7500)]
def an(x, d):
    g, v = d['gci'], d['vo']; T0 = np.array([a[1][0] for a in d['al']]); P = [a[0] for a in d['al']]; o = []
    for lo, hi in BA:
        X = resample_poly(sosfiltfilt(butter(4, [lo, hi], 'bandpass', fs=16000, output='sos'), x), 4, 1); E, I, C = np.zeros(10), np.zeros(10), []
        for k in range(2, len(g) - 4):
            if v[k - 2:k + 4].min() <= 0 or P[max(0, np.searchsorted(T0, g[k], side='right') - 1)] not in VO or np.abs(np.diff(np.log(np.diff(g[k - 2:k + 4])))).max() > .06 or g[k + 3] * 64000 + 2 > len(X): continue
            T = g[k + 1] - g[k]; t = np.arange(200) / 200 * T; s = np.array([np.interp((g[j] + t) * 64000, np.arange(len(X)), X) for j in range(k - 2, k + 3)]); m = np.array([1, 4, 6, 4, 1]) / 16 @ s; r = np.array([1, -4, 6, -4, 1]) @ s / 70 ** .5; e = (m ** 2).sum(); 
            dm = np.gradient(m); E += (m ** 2).reshape(10, 20).sum(1); I += (r ** 2).reshape(10, 20).sum(1); C.append([(r @ m) ** 2 / e, max(0, (r @ dm) ** 2 / (dm @ dm)), r @ r])
        C = np.array(C).sum(0); o.append((E / E.sum() * 100, I / I.sum() * 100, 10 * np.log10(E.sum() / I.sum()), C[0] / C[2] * 100, C[1] / C[2] * 100))
    return o
def tab(n, S):
    for b, (lo, hi) in enumerate(BA): z = [np.mean([s[b][j] for s in S], 0) for j in range(5)]; print('%-10s %4d-%4d  regular %s | irregular %s | reg/irr %+5.1f dB; irregular = size of the pulse %3.0f %%, = place of the pulse %3.0f %%' % (n, lo, hi, ' '.join('%2.0f' % v for v in z[0]), ' '.join('%2.0f' % v for v in z[1]), *z[2:]), flush=True)
V = [os.path.basename(f)[:-4] for f in sorted(glob.glob(sys.argv[1] + '/*.wav'))]; tab('recording', [an(D[i]['x'].astype(float), D[i]) for i in V])
for p in sys.argv[1:]: tab(p.split('/')[-1], [an(sf.read(f'{p}/{i}.wav')[0], D[i]) for i in V])
