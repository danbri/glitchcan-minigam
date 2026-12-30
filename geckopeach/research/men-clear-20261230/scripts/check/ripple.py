"""Narrow resonances (hollow, nasal, metallic)? Long-term spectrum of the vowels, 43 ms windows, 1.2 to 9 kHz: smooth over 1/8 octave less smooth over 1 octave. The middle value over the vowels, not the mean: a vowel of a reader with a wrong border has a part of an S in it, and a mean shows only this. Persistent peaks are a colour that stays in all sounds. Also for each vowel (3 examples or more): standard deviation and largest peak, middle over the vowels.
  python3 ripple.py <folder of levels.py (readers)> <folder of readers> <our folder> <texts.json> <out.json> <forms ...>"""
import collections, glob, json, os, sys, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../real-readers-20261229/scripts/check')
from lay import *; from multiprocessing import Pool
N, HOP = 2048, 480; F = np.fft.rfftfreq(N, 1 / FS); Q = 1200 * 2 ** (np.arange(0, 35) / 12); db = lambda v: 10 * np.log10(np.maximum(v, 1e-16))
BIN = lambda w: np.array([np.exp(-.5 * (np.log2(np.maximum(F, 1) / f) / (w / 2.355)) ** 2) / np.exp(-.5 * (np.log2(np.maximum(F, 1) / f) / (w / 2.355)) ** 2).sum() for f in Q]); A1 = BIN(1 / 8)
def rip(d): # d: dB at the places Q. The wide smoothing is of the dB curve with a line taken away, so a slope gives no ripple
    x = np.log2(Q); k = np.exp(-.5 * ((x[:, None] - x[None]) / (1 / 2.355)) ** 2); o = np.empty(len(Q))
    for i in range(len(Q)): c = np.polyfit(x - x[i], d, 1, w=np.sqrt(k[i])); o[i] = d[i] - c[1]
    return o
def one(a):
    n, L = a; G = collections.defaultdict(list)
    for a, b, our in L:
        x, P = ours(a, b) if our else (read(a)[0], b); W = np.array([np.abs(np.fft.rfft(x[c:c + N] * np.hanning(N))) ** 2 for c in range(0, len(x) - N, 2 * HOP)]); e = W[:, (F >= 150) & (F < 5000)].sum(1); q = np.median(W[e <= np.quantile(e, .08)], 0) # the noise of the room
        for p in P:
            d = p['t1'] - p['t0']
            if p['p'] in V and d > .05:
                m, r = int((p['t0'] + p['t1']) / 2 * FS), int(max(0, .3 * d * FS - N // 2)); s = [np.abs(np.fft.rfft(x[c - N // 2:c + N // 2] * np.hanning(N))) ** 2 for c in range(m - r, m + r + 1, HOP) if c >= N // 2 and c + N // 2 <= len(x)]
                if s: s = np.mean(s, 0); s = np.maximum(s - q, .1 * s); G[p['p']].append(db(A1 @ (s / s[(F > 150) & (F < 5000)].sum())))
    al = np.median([s for v in G.values() for s in v], 0); r = rip(al); q = [rip(np.median(v, 0)) for v in G.values() if len(v) >= 3]; return n, dict(sd=float(r.std()), peak=float(r.max()), at=float(Q[r.argmax()]), dip=float(r.min()), dipat=float(Q[r.argmin()]), vsd=float(np.median([z.std() for z in q])), vpeak=float(np.median([z.max() for z in q])), curve=r.round(1).tolist(), level=al.round(1).tolist())
if __name__ == '__main__':
    lev, rd, our, texts, out, *K = sys.argv[1:]; ids = [i for i in json.load(open(texts)) if os.path.exists(f'{our}/{K[0]}/{i}.wav')]; J = []
    for f in sorted(glob.glob(lev + '/[pl][0-9]*.json')): s = os.path.basename(f)[:-5]; J.append((s, [(glob.glob(f'{rd}/{s}/{i}.*')[0], P, 0) for i, P in json.load(open(f))['borders'].items()]))
    J += [(n, [(f'{our}/{n}', i, 1) for i in ids]) for n in K]
    with Pool(2) as p: R = dict(p.map(one, J, 1))
    M = ('sd', 'peak', 'dip', 'vsd', 'vpeak')
    for pre, w in (('p', 'VCTK'), ('l', 'LibriTTS')): v = np.array([[r[m] for m in M] for n, r in R.items() if n not in K and n[0] == pre]); print('%-20s %2d ' % (w, len(v)) + '  '.join('%s %.1f %.1f %.1f' % (m, *np.quantile(v[:, j], [.1, .5, .9])) for j, m in enumerate(M)), '(10, 50, 90 %)')
    for n in K: r = R[n]; print('%-20s    ' % n + '  '.join('%s %.1f' % (m, r[m]) for m in M), ' peak at %.0f Hz, dip at %.0f Hz' % (r['at'], r['dipat']))
    print('kHz', ' '.join('%5.1f' % (q / 1000) for q in Q[::2])); [print('%-20s' % n, ' '.join('%5.1f' % x for x in R[n]['curve'][::2])) for n in K]
    P, L = [np.array([r['level'] for n, r in R.items() if n not in K and n[0] == c]) for c in 'pl']; g = (np.median(P, 0) + np.median(L, 0)) / 2; hi, lo = [f(np.quantile(P, z, 0), np.quantile(L, z, 0)) for f, z in ((np.maximum, .9), (np.minimum, .1))]
    print('level less the goal (mean of the two middle readers), dB; * outside 10 to 90 % of both kinds')
    for n, d in [('highest usual', hi - g), ('lowest usual', lo - g)] + [(n, np.array(R[n]['level']) - g) for n in K]: print('%-20s' % n, ' '.join('%4.0f%s' % (x, '*' if n in R and not (l <= x <= h) else ' ') for x, h, l in zip(d[::2], (hi - g)[::2], (lo - g)[::2])))
    json.dump(dict(R, goal=g.tolist(), hi=hi.tolist(), lo=lo.tolist()), open(out, 'w'))
