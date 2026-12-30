"""Own levels of the check (not measure.py): 20 ms windows each 4 ms; the inner 70 % of a long sound, all of a stop. dB against the mean of the own vowels, 150 to 5000 Hz. Noise of the pauses taken away.
  python3 levels.py <folder of readers> <who.json> <folder of our forms> <out folder>     our folder: <form>/<text>.wav and .json; readers: <reader>/<text>.flac or .wav"""
import json, os, sys, numpy as np
from multiprocessing import Pool
from lay import *
E = [80, 160, 400, 800, 1300, 2000, 3000, 4000, 5500, 7500, 9500, 11000, 13000, 16000]; N = 960; F = np.fft.rfftfreq(N, 1 / FS); B = np.array([(F >= a) & (F < b) for a, b in zip(E, E[1:])]).astype(float); REF = (F >= 150) & (F < 5000)
K = 10 ** (.4 / (1 + (1500 / np.maximum(F, 1)) ** 4)) * ((F >= 500) & (F < 11000)); db = lambda v: 10 * np.log10(np.maximum(v, 1e-14)); HOP = 192
def spec(x):
    x = np.r_[np.zeros(N // 2), x, np.zeros(N)]; n = (len(x) - N) // HOP; return np.abs(np.fft.rfft(x[np.arange(n)[:, None] * HOP + np.arange(N)] * np.hanning(N), axis=1)) ** 2
def person(O):
    """O: text -> (x, P)"""
    S = {i: spec(x) for i, (x, P) in O.items()}; A = np.concatenate(list(S.values())); e = A[:, REF].sum(1); q = np.median(A[e <= np.quantile(e, .06)], 0); cl = lambda m: np.maximum(m - q, .1 * m); T = lambda t: int(round(t * FS / HOP))
    ref = cl(np.concatenate([S[i][T(p['t0']):T(p['t1'])] for i, (x, P) in O.items() for p in P if p['p'] in V]).mean(0)); r, k = db(ref[REF].sum()), db(ref @ K); R = []
    for i, (x, P) in O.items():
        for n, p in enumerate(P):
            d = p['t1'] - p['t0']; stop = p['p'] in 'PTKBDG'
            if d < .025: continue
            a, b = (T(p['t0']), T(p['t1'] + .008)) if stop else (T(p['t0'] + .15 * d), T(p['t1'] - .15 * d)); s = S[i][a:max(b, a + 1)]
            if not len(s): continue
            m = cl(s.mean(0)); R.append([kinds(P, n)[0], i, n, round(d * 1000), *[round(float(v), 1) for v in db(B @ m) - r], round(float(db(m @ K) - k), 1), round(float(db((s @ K).max()) - k), 1)])
    al = np.concatenate([S[i][T(P[0]['t0']):T(P[-1]['t1'])] for i, (x, P) in O.items()]); m = cl(al.mean(0)); return dict(sounds=R, whole=[round(float(v), 1) for v in db(B @ m) - db(m[(F >= 80) & (F < 11000)].sum())], over={str(h): round(float(db(m[(F >= h) & (F < 11000)].sum() / m[(F >= 80) & (F < 11000)].sum())), 1) for h in (1000, 2000, 4000, 8000)}, noise=[round(float(v), 1) for v in db(B @ q) - r])
def one(a):
    s, L, mine, out = a; O = {}
    for i, f in L.items():
        if not os.path.exists(f'{mine}/{i}.wav'): continue
        x, P = ours(mine, i); y, fs = read(f)
        try: Q = lay(P, x, y)
        except Exception: print('no path', s, i); continue
        if good(Q, y): O[i] = (y, Q)
        else: print('laying not good', s, i)
    r = person(O); r['fs'] = fs; r['texts'] = sorted(O); json.dump({**r, 'borders': {i: P for i, (y, P) in O.items()}}, open(f'{out}/{s}.json', 'w')); print(s, len(O), 'of', len(L), flush=True)
if __name__ == '__main__':
    rd, who, our, out = sys.argv[1:5]; W = json.load(open(who)); os.makedirs(out, exist_ok=True); L = readers(rd, W); OLD = dict(M='presenthigh', F='airhigh')
    with Pool(int(os.environ.get('JOBS', 2))) as p: p.map(one, [(s, L[s], f"{our}/{OLD[W[s]['sex']]}", out) for s in W if not os.path.exists(f'{out}/{s}.json')], chunksize=1)
