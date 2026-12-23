"""Are the ends of our questions like those of real speakers? Pitch measured in the SOUND (Praat, the same for all); energy distance between two sets of ends (level before the nucleus + nine points; semitones in the man's scale).
  python3 like.py <corpus.pkl> <man.pkl> <kind yn|wh|.> <letter y|w|s> <folder of say.mjs>[,<folder of another seed> ...] ... [texts.json]    Real against real: speakers never used in the training against the others."""
from mel import *
import json, soundfile as sf, parselmouth
from pdata import rime, anchors
s = open(H + '/collect.py').read(); exec(s[s.index('def pitch'):s.index('def level')]); TX = sys.argv.pop() if sys.argv[-1].endswith('.json') else H + '/texts-m.json'; C, M = load(*sys.argv[1:3]); kind, let = sys.argv[3:5]; rng = np.random.default_rng(0)
ok = [o for o in C if o['kind'] == kind and len(o['kinds']) == 1 and 4 <= len(o['y']) <= 16]; A = np.array([tail(o, *parts(o)[0][1:]) for o in ok if not o['held']]); B = np.array([tail(o, *parts(o)[0][1:]) for o in ok if o['held']])
D = lambda X, Y: np.sqrt(((X[:, None] - Y[None]) ** 2).mean(2)); en = lambda X, Y: 2 * D(X, Y).mean() - D(X, X).sum() / len(X) / (len(X) - 1) - D(Y, Y).sum() / len(Y) / (len(Y) - 1)
T = json.load(open(TX)); import subprocess
def ends(fs):
    R = []
    for f in fs.split(','):
        I = json.load(open(f + '/info.json')); ids = [i for i in I if i[0] == let and i in T]; W = []
        for i in ids:
            P = I[i]['phones']; k = 0; S = []; ws = I[i]['words']; words = T[i].rstrip('.?').replace(',', '').split()
            for j, (w, n) in enumerate(ws): S.append(dict(t=w, end='' if j < len(ws) - 1 else T[i][-1], phones=[[p, 1 if p in V else -1, a, b] for p, a, b in P[k:k + n]], pause=False)); k += n
            W.append(S)
        tmp = '/tmp/like-%d' % os.getpid(); json.dump(W, open(tmp, 'w')); subprocess.run(['node', H + '/corpus.mjs', tmp, tmp + 'o'], check=True, stdout=subprocess.DEVNULL); C2 = json.load(open(tmp + 'o')); os.remove(tmp); os.remove(tmp + 'o')
        for i, c in zip(ids, C2):
            x, fs_ = sf.read(f'{f}/{i}.wav'); t0, y = pitch(x, fs_); v = np.isfinite(y); Tt = t0 + .01 * np.arange(len(y)); t = np.array([[a, b] for _, a, b in I[i]['phones']]); ph = [dict(p=p) for p in c['ph']]; y = y - 3.88
            m = np.flatnonzero(v); md = np.array([np.median(y[m[(m > k - 20) & (m < k + 20)]]) for k in m]); v[m[np.abs(y[m] - md) > 9]] = False
            o = dict(y=np.array([np.interp(anchors(*rime(q, ph, t)), Tt[v], y[v]) for q in c['syl']]), x=np.array(c['x'], np.float32), kinds=c['kinds'], syl=c['syl']); R.append(tail(o, *parts(o)[0][1:]))
    return np.array(R)
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); show = lambda n, X, ref: print('%-28s n %3d  distance %.2f (90 %% range of samples of the same size %.2f to %.2f)  mean' % (n, len(X), en(X, ref), *np.percentile([en(X[rng.choice(len(X), len(X))], ref) for _ in range(200)], [5, 95])), X.mean(0)[[0, 1, 5, 9]].round(1), 'SD of the end %.1f' % X[:, -1].std(), flush=True)
n = sum(1 for i in T if i[0] == let); q = [en(B[rng.choice(len(B), n, False)], A) for _ in range(500)]; print(f'{kind}: {len(A)} ends of the training speakers; the others: {len(B)}'); print('real, %d ends of speakers not used: distance median %.2f, 95 %% under %.2f' % (n, np.median(q), np.percentile(q, 95)))
for f in sys.argv[5:]: show(f.split(',')[0].split('/')[-1] + (' +' if ',' in f else ''), ends(f), A)
