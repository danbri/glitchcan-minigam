"""The wander of the periods of the women, fitted as ../pros/irrfit.py did for the man (same measure, same search).   python3 irr4.py [--fit] <out.json> [speaker ...]
Recordings: every 6th training sentence of each woman, repaired closure instants of ../speakers (data/<speaker>.pkl). Without --fit: only the table (recordings, the man's settings)."""
from four import *
import subprocess, soundfile as sf, pickle
import jitter as J
A = [a for a in sys.argv[1:] if a[0] != '-']; out, WHO = A[0], A[1:] or ['slt', 'clb']; VO = set('B D G DX V DH Z ZH JH M N NG L R W Y'.split()); K = []; REC = {}
for k in WHO:
    c = f'{S}/{k}/jit.pkl'; s = Spk(k); I = s.train[::6]
    if not os.path.exists(c):
        D = pickle.load(open(f'/home/user/wt-diff-dl/r3spk/data/{k}.pkl', 'rb')); R = []
        for i in I: x, fs = sf.read(f'/home/user/wt-diff-dl/r3spk/{k}/wav/{i}.wav'); R += J.periods(x, D[i]['gci'], D[i]['vo'] if 'vo' in D[i] else D[i]['v'], rmin=.8)
        pickle.dump(R, open(c, 'wb')); del D
    REC[k] = pickle.load(open(c, 'rb')); print(k, len(I), 'sentences', len(REC[k]), 'runs', sum(map(len, REC[k])), 'periods', flush=True)
    for i in I: f, m = s.F[i], s.M[i]; T = [anchors(*rime(q, f['ph'], m['t'])).tolist() for q in f['syl']]; K.append(dict(phones=[dict(p=p['p'], t0=a[0], t1=a[1]) for p, a in zip(f['ph'], m['t'].tolist())], knots=[[a, b] for x, y in zip(T, m['y'].tolist()) for a, b in zip(x, y)], dur=m['t'][-1, 1] + .05))
json.dump(K, open(S + '/irrin.json', 'w')); src = open(H + '/../pros/irrfit.py').read(); exec(src[src.index('H=5;Z={}'):src.index('real=stats(')])  # det(), cl, stats(), nm: the same measure
MAN = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../../../data/prosody-man.json'))['irr']; SC = np.array([.02, .1, .1] + [.05] * 5 + [.4, .3, .2, .3, .2, .1, .2]); lg = lambda R: [np.log(r[:, 1]) for r in R]; real = stats(lg(sum(REC.values(), [])))
def sim(L):
    json.dump(L, open(S + '/irrset.json', 'w')); subprocess.run(['node', os.path.dirname(os.path.abspath(__file__)) + '/irr4.mjs', S], check=True); o = []
    for r in json.load(open(S + '/irrout.json')):
        l = []
        for k, g in zip(K, r):
            g = np.array(g); d = np.log(np.diff(g)); t = g[:-1]; v = np.zeros(len(t), bool)
            for p in k['phones']:
                if p['p'][0] in 'AEIOU' or p['p'] in VO: v |= (t >= p['t0']) & (t < p['t1'])
            a = np.flatnonzero(np.diff(np.r_[0, v, 0])); l += [d[x:y] for x, y in zip(a[::2], a[1::2])]
        o.append(stats(l))
    return o
pr = lambda n, v: print('%-8s' % n + ' '.join('%6.2f' % q for q in v), flush=True); print(' ' * 8 + ' '.join('%6s' % n for n in nm)); [pr(k, stats(lg(REC[k]))) for k in WHO]; pr('both', real); man = MAN; pr('man set', sim([man])[0])
if '--try' in sys.argv:
    L = dict(none=dict(MAN, walk=0, white=0), half=dict(MAN, walk=.004, white=.0006), half_s=dict(MAN, walk=.004, white=.0006, start=8.), h3=dict(MAN, walk=.003, white=.0006, start=12, run=.8), h4=dict(MAN, walk=.0035, white=.0006, start=12, nStart=3, end=6, run=.9), h5=dict(MAN, walk=.0045, white=.0004, start=8, run=.9, keep=.8)); [pr(k, v) for k, v in zip(L, sim(list(L.values())))]
if '--fit' in sys.argv:
    rng = np.random.default_rng(0); x = np.array([np.log(.0045), np.log(.0006), .75, .6, 10., 3., 7., 2.]); sg = np.array([.2, .4, .05, .15, 4., 1., 3., .8]); c = lambda s: float((np.minimum(np.abs((s - real) / SC), 4) ** 2).sum())
    mk = lambda x: dict(walk=float(np.exp(x[0])), white=float(np.exp(x[1])), keep=float(np.clip(x[2], .5, 1)), run=float(max(0, x[3])), start=float(max(0, x[4])), nStart=float(max(.5, x[5])), end=float(max(0, x[6])), nEnd=float(max(.5, x[7])))
    for it in range(12): X = x + sg * rng.normal(size=(24, 8)); X[0] = x; R = sim([mk(q) for q in X]); C = np.array([c(s) for s in R]); o = np.argsort(C)[:6]; x = X[o].mean(0); sg = X[o].std(0) * 1.1 + .02 * np.abs(x) + 1e-3; print(it, round(C.min(), 2), flush=True)
    b = {k: round(v, 5) for k, v in mk(X[o[0]]).items()}; pr('model', R[o[0]]); json.dump(b, open(out, 'w')); print(b)
