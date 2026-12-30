"""Our persons beside real readers, only the physical numbers.   python3 compare.py <readers folder of flac> <cache.pkl> <woman|man>=<folder of wav or flac> ...
For each folder: change of period, strength and form, noise over pulses in five steps of loudness against the range of 72 readers (../data/source.json); peak of the cepstrum and depth between the harmonics against the readers of the folder."""
import glob, json, os, pickle, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../scripts', H + '/../../where-lost-20261230/scripts', H + '/../../natural-20261222/plansound', H + '/../../natural-20261222/diff/scripts', H + '/../../../..']; os.environ['JAX_PLATFORMS'] = 'cpu'
import numpy as np, real as R; from judge import cepstrum, phys; from multiprocessing import Pool
S = json.load(open(H + '/../data/source.json')); STEP = {'-4': (-4, 99), '-8': (-8, -4), '-12': (-12, -8), '-16': (-16, -12), '-24': (-24, -16)}; DEEP = ('cepstrum', 'depth_low', 'depth_mid', 'depth_high', 'depth_top')
def f(a):
    try:
        x = R.load(a[0]); x = x[max(0, np.flatnonzero(np.abs(x) > .01)[0] - 800):]; p = phys(x); r, s = R.one(x, a[1]); return a[0], r and {k: v for k, v in r.items() if k != 'beat'}, s, dict(cepstrum=cepstrum(x), **{k: p[k] for k in DEEP[1:]})
    except Exception as e: print(a[0], repr(e)[:80]); return a[0], None, 0, None
def sign(v): x = R.load(v); return R.one(x[max(0, np.flatnonzero(np.abs(x) > .01)[0] - 800):], None)[1]
def run(files, pool, ours=False): # the polarity of our engine is known: the closing goes down
    s = 1 if ours else np.sign(sum(pool.map(sign, files[:3])) + .1); return pool.map(f, [(v, s) for v in files], chunksize=2)
def deep(Q): return {k: float(np.mean([q[3][k] for q in Q if q[3]])) for k in DEEP}
if __name__ == '__main__':
    C = pickle.load(open(sys.argv[2], 'rb')) if os.path.exists(sys.argv[2]) else {}; N = {}
    with Pool(int(os.environ.get('JOBS', 2))) as pool:
        if 'readers' not in C:
            by = {}; [by.setdefault(os.path.basename(q).split('_')[0], []).append(q) for q in sorted(glob.glob(sys.argv[1] + '/*.flac'))]; C['readers'] = {w: (lambda Q: (float(np.median(np.concatenate([q[1]['hz'] for q in Q if q[1]]))), deep(Q)))(run(v[:3], pool)) for w, v in list(by.items())[::3] if len(v) > 2}; pickle.dump(C, open(sys.argv[2], 'wb'))
        for a in sys.argv[3:]:
            sex, d = a.split('='); F = sorted(glob.glob(d + '/*.wav') + glob.glob(d + '/*.flac')); key = (d, len(F))
            if key not in C: C[key] = run(F, pool, True); pickle.dump(C, open(sys.argv[2], 'wb'))
            N.setdefault(sex, []).append((os.path.basename(d), C[key]))
    for sex, L in N.items():
        G = S[{'woman': 'women', 'man': 'men'}[sex]]; T = [{k: R.table([q[1] for q in Q if q[1]], *b) for k, b in STEP.items()} for _, Q in L]; D = [deep(Q) for _, Q in L]; RD = [d for h, d in C['readers'].values() if (h > 160) == (sex == 'woman')]; print('\n' + sex, len(RD), 'readers for the last rows;   middle (10 to 90 %)  | ' + ' | '.join(n for n, _ in L)); mark = lambda v, lo, hi: '%.2f%s' % (v, '' if lo <= v <= hi else ' <' if v < lo else ' >'); inside = [0] * len(L); all_ = 0
        for k in ('period', 'strength', 'form1', 'form2', 'noise0', 'noise1', 'noise2', 'noise3', 'noise4', 'noise5'):
            for s in STEP: lo, m, hi, _ = G[f'{k} {s}']; v = [t[s][k] for t in T]; print('%-9s %4s  %6.2f (%.2f to %.2f) | ' % (k, s, m, lo, hi) + ' | '.join(mark(x, lo, hi) for x in v)); all_ += 1; inside = [a + (lo <= x <= hi) for a, x in zip(inside, v)]
        for k in DEEP: lo, m, hi = np.quantile([d[k] for d in RD], [.1, .5, .9]); print('%-14s  %6.2f (%.2f to %.2f) | ' % (k, m, lo, hi) + ' | '.join(mark(d[k], lo, hi) for d in D))
        print('inside, of', all_, inside)
