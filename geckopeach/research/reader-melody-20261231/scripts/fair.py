"""Melodies in recordings of real readers (WORLD, only the pitch changes): ../README.md, section 3.
  python3 fair.py <table prefix> <folder of pick.py> <out folder> [name=melody.npy ...]      -> <out>/<name>/1/<clip>.wav, 16 kHz     ONLY=name,name
own4, warp, wrong, flat, r, p, h are always made. ARCTIC: python3 fair.py <table prefix> arctic:<folder <reader>/<id>.wav> <out> ...   then also `other`, the melody of another reader of the same sentence."""
import json, os, sys, zlib, numpy as np, soundfile as sf, pyworld as pw
from tables import Table; from scipy.signal import resample_poly
prefix, src, out, *more = sys.argv[1:]; T = Table(prefix); F = T.first; row = {}; [row.setdefault((q['reader'], q['id']), []).append(j) for j, q in enumerate(T.S)]; st = lambda f: 12 * np.log2(np.maximum(f, 1) / 100)
Y = {k: T.same(T.today(k)) for k in 'rph'}; Y.update({a.split('=')[0]: T.same(np.load(a.split('=', 1)[1])) for a in more}); y0 = T.y.copy()
for a, b in zip(F[:-1], F[1:]): # the places where no pitch was measured: between the neighbours
    o = T.o[a:b].reshape(-1) > 0
    if o.any(): y0[a:b] = np.interp(np.arange(4 * (b - a)), np.flatnonzero(o), T.y[a:b].reshape(-1)[o]).reshape(-1, 4)
Y['own4'] = y0; arctic = src.startswith('arctic:'); only = set(os.environ.get('ONLY', '').split(',')) - {''}
if arctic:
    src = src[7:]; C = {f'{r}-{i.split("_")[1]}': dict(reader=r, ids=[i], kind='st', sex=T.sex[r]) for r, i in row}; same = {}; [same.setdefault(i, {}).__setitem__(r, j) for (r, i), (j, *_) in row.items()]; Y['other'] = y0.copy(); rs = sorted(T.who)
    for i, v in same.items():
        for r, j in v.items(): # the next reader of the same sex who has this sentence with the same syllables
            L = [q for q in rs[rs.index(r) + 1:] + rs[:rs.index(r)] if T.sex[q] == T.sex[r] and q in v and F[v[q] + 1] - F[v[q]] == F[j + 1] - F[j]]
            if L: q = v[L[0]]; Y['other'][F[j]:F[j + 1]] = y0[F[q]:F[q + 1]]
else: C = json.load(open(src + '/clips.json'))
os.environ.setdefault('GAP', '.4'); names = ['own', 'own4', 'warp', 'wrong', 'flat', *[k for k in Y if k != 'own4']]; names = [n for n in names if not only or n in only]; X = {}
def sound(r, i):
    x, sr = sf.read(f'{src}/{r}/{i.split("_")[1]}.wav' if arctic else f'{src}/{i}.wav'); x = x.astype(np.float64); lo, hi = (60, 350) if T.sex[r] == 'M' else (90, 600); f0, t = pw.harvest(x, sr, lo, hi, 5.); f0 = pw.stonemask(x, f0, t, sr); return x, sr, f0, t
def line(f0): on = f0 > 0; return np.interp(np.arange(len(f0)), np.flatnonzero(on), st(f0[on]))
for n in names: os.makedirs(f'{out}/{n}/1', exist_ok=True)
L = list(C)
for z, c in enumerate(L):
    q = C[c]; r = q['reader']; m, w = T.who[r]; k = w / T.width[T.sex[r]]; N = {n: [] for n in names}
    if all(os.path.exists(f'{out}/{n}/1/{c}.wav') for n in names): continue
    for i in q['ids']:
        x, sr, f0, t = sound(r, i); on = f0 > 0; own = line(f0); env = pw.cheaptrick(x, f0, t, sr), pw.d4c(x, f0, t, sr); rng = np.random.default_rng(zlib.crc32(i.encode())); a, b = [], {n: [] for n in Y}
        for j in row[r, i]:
            R = np.array(T.S[j]['times']); a.append((R[:, :1] + (R[:, 1:] - R[:, :1]) * (np.array([.04, .35, .65, .96]) - .04) / .92).reshape(-1)); [b[n].append(Y[n][F[j]:F[j + 1]].reshape(-1)) for n in Y]
        a = np.concatenate(a); a = np.maximum.accumulate(a + np.arange(len(a)) * 1e-6)
        for n in names:
            if n == 'own': s = own
            elif n == 'warp': p = np.arange(0, t[-1] + .5, .25); s = np.interp(t + np.interp(t, p, rng.uniform(-.06, .06, len(p))), t, own)
            elif n == 'flat': s = m + .1 * (own - m)
            elif n == 'wrong': # another sentence of the same reader, or the nearest clip of another reader of the same sex
                o = [(C[e]['reader'], v) for e in L[z + 1:] + L[:z] for v in C[e]['ids'] if C[e]['sex'] == q['sex'] and v != i and (not arctic or C[e]['reader'] == r)]; o = sorted(o, key=lambda v: v[0] != r)[0]; f = sound(*o)[2]; v = line(f); v = v[np.flatnonzero(f > 0)[0]:np.flatnonzero(f > 0)[-1]]; e = np.flatnonzero(on); m1, w1 = T.who[o[0]]; s = np.interp((np.arange(len(f0)) - e[0]) / (e[-1] - e[0]), np.linspace(0, 1, len(v)), (v - m1) * w / w1 + m)
            else: s = m + k * np.interp(t, a, np.concatenate(b[n]))
            N[n].append(np.r_[pw.synthesize(np.where(on, 100 * 2 ** (np.clip(s, m - 16, m + 18) / 12), 0.), *env, sr, 5.), np.zeros(int(float(os.environ['GAP']) * sr))])
    for n in names: y = np.concatenate(N[n]); y = resample_poly(y, 2, 3) if sr == 24000 else y; sf.write(f'{out}/{n}/1/{c}.wav', np.clip(y, -1, 1), 16000, subtype='PCM_16')
    if z % 20 == 19: print(z + 1, flush=True)
print('clips', len(L), names)
