"""How much is the irregular part of voiced sound worth to the judge?   python3 irrswap.py <folder of our V at the recorded times (data-r.pkl)>
Period by period (Hann windows over two periods, added): the regular part = weighted mean of five periods at their instants; the irregular part = the rest. Exchange between recording and ours. Four parts of ear, x 100, paired."""
import sys, os, pickle, glob, numpy as np, soundfile as sf
sys.path.insert(0, '/home/user/wt-gate/geckopeach/research/controller-20261223/gate'); import score as SC
from scipy.signal import resample_poly
M_ = SC.models(); s0 = M_['s'][0]; D = pickle.load(open('/home/user/wt-diff-dl/r3net/data-r.pkl', 'rb'))
def sc(x): y = M_['E'].norm(x, 16000, 1); a = M_['f'](*M_['E'].pad(y))[0]; return (np.r_[np.asarray(a), 5 - float(M_['ut'].score(y))] - s0[:, 0]) / (s0[:, 1] - s0[:, 0])
def split(x, d):
    """x -> regular part, irregular part (sum = x); outside even voiced speech all is regular"""
    g, v = d['gci'], d['vo'] > 0; X = resample_poly(x, 4, 1); ax = np.arange(len(X)) / 64000; r = np.zeros(len(x)); ok = np.zeros(len(g), bool)
    for k in range(2, len(g) - 3): ok[k] = v[k - 2:k + 4].all() and np.abs(np.diff(np.log(np.diff(g[k - 2:k + 4])))).max() < .1
    for k in range(3, len(g) - 3):
        if not ok[k]: continue
        a, b = int(np.ceil(g[k - 1] * 16000)), int(np.floor(g[k + 1] * 16000)); t = np.arange(a, b + 1) / 16000
        if b + 1 >= len(x): continue
        tau = t - g[k]; w = np.where(tau < 0, .5 + .5 * np.cos(np.pi * tau / (g[k] - g[k - 1])), .5 + .5 * np.cos(np.pi * tau / (g[k + 1] - g[k]))); m = sum(q * np.interp(g[k + j] + tau, ax, X) for j, q in zip(range(-2, 3), (1, 4, 6, 4, 1))) / 16; r[a:b + 1] += w * (np.interp(t, ax, X) - m)
    return x - r, r
O = {}
def show():
    print('%-42s %s' % ('x 100, n = %d' % len(O['ours']), '  '.join('%-11s' % q for q in ('near6', 'near9', 'fault7', 'utmos', 'EAR'))))
    for k, v in O.items(): b = 'recording' if k.startswith('rec') else 'ours'; e = np.array(v) * 100; e = np.c_[e, e.mean(1)]; q = np.array(O[b]) * 100; q = np.c_[q, q.mean(1)]; e = e - q if k != b else e; print('%-42s %s' % (k if k == b else '  ' + k, '  '.join('%+4.0f +- %-3.0f' % z for z in zip(e.mean(0), e.std(0, ddof=1) / len(e) ** .5))))
if __name__ == '__main__':
    for f in sorted(glob.glob(sys.argv[1] + '/*.wav'))[:12]:
        i = os.path.basename(f)[:-4]; d = D[i]; x = d['x'].astype(float); y = sf.read(f)[0]; n = min(len(x), len(y)); x, y = x[:n], y[:n]; a = np.convolve(x ** 2, np.ones(400), 'same'); m = a > a.max() * .003; y = y * np.sqrt((x[m] ** 2).sum() / (y[m] ** 2).sum()); (xr, xi), (yr, yi) = split(x, d), split(y, d)
        for k, z in {'recording': x, 'recording, irregular part away': xr, 'recording, irregular x 1.6': xr + 1.6 * xi, 'recording, OUR irregular part': xr + yi, 'ours': y, 'ours, irregular part away': yr, 'ours, irregular part of the RECORDING': yr + xi, 'ours + white noise with the level of xi': yr + np.random.default_rng(0).normal(size=n) * np.sqrt(np.convolve(xi ** 2, np.hanning(321) / 160, 'same'))}.items(): O.setdefault(k, []).append(sc(z))
    show()
