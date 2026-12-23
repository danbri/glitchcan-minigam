"""Where does the speed of the pitch get lost? Speed = mean |movement over 50 ms| in voiced runs, of: the recording; lines through the four real values of each syllable (12 ms smoothing, as src/prosody.js).
Then the real pitch minus the lines in each kind of phone (the dips of the consonants).   python3 speed.py"""
import json, pickle, os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../pros']; from pdata import rime, anchors
S = '/home/user/wt-diff-dl/vary'
def lines(o, f):
    T = np.concatenate([anchors(*rime(s, f['ph'], o['t'])) for s in f['syl']]); c = np.interp(o['f0'][0], T, o['y'].ravel()); w = np.exp(-.5 * (np.arange(-7, 8) * .005 / .012) ** 2); return np.convolve(np.pad(c, 7, 'edge'), w / w.sum(), 'valid')
def speed(g, v):
    d = np.diff(np.r_[0, v, 0].astype(int)); D = [np.zeros(0)]
    for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0]):
        if b - a > 10: s = np.array([np.median(g[max(a, i - 2):min(b, i + 3)]) for i in range(a, b)]); D.append(np.minimum(60, np.abs(s[10:] - s[:-10]) / .05))
    return np.concatenate(D)
if __name__ == '__main__':
    F = json.load(open(S + '/feats.json')); M = pickle.load(open(S + '/man.pkl', 'rb')); A = []; B = []; E = {}
    for i in F:
        if M[i]['split'] != 'train': continue
        o, f = M[i], F[i]; tt, g = o['f0']; v = np.isfinite(g); c = lines(o, f); A.append(speed(g, v).mean()); B.append(speed(c, v).mean()); e = g - c
        for (a, b), p in zip(o['t'], f['ph']):
            for u in (.1, .3, .5, .7, .9): E.setdefault(p['p'], [[] for _ in range(5)])[int(u * 5)].append(e[np.abs(tt - a - (b - a) * u).argmin()])
    print('speed, semitones/s: recordings %.1f +- %.1f, lines through four real values %.1f' % (np.mean(A), np.std(A) / len(A) ** .5, np.mean(B)))
    print('real minus lines, median (semitones) at 10 30 50 70 90 % of the phone, and quartile range in the middle')
    for p, q in sorted(E.items()): z = [np.array(r)[np.isfinite(r)] for r in q]; print('  %-3s n %4d (voiced %3.0f %%)  %s   %.2f' % (p, len(q[2]), 100 * len(z[2]) / len(q[2]), ' '.join('%+.2f' % np.median(r) if len(r) > 20 else '  -  ' for r in z), np.subtract(*np.percentile(z[2], [75, 25])) if len(z[2]) > 20 else np.nan))
