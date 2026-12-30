"""Single sounds by what follows (pause, sound without voice, sound with voice, open sound): loudness of the weakest and loudest 5 %, readers and ours; and how a last N, M, NG joins the vowel before it.
  python3 places.py <folder of levels.py (readers)> <our folder> <texts.json> <out.json> <forms ...>
Join: loudness (80 to 5000 Hz) of the nasal less that of the vowel before it; the largest change of this loudness in 20 ms within 40 ms of the border; the same for 800 to 5500 Hz. A star: more than 3 dB outside the 5 to 95 % range of single sounds of BOTH kinds of readers."""
import collections, glob, json, os, sys, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../real-readers-20261229/scripts/check')
from lay import *; from levels import person, spec, F, HOP; from multiprocessing import Pool
VL = set('P T K F TH S SH CH HH'.split()); VC = set('B D G V DH Z ZH JH'.split()); db = lambda v: 10 * np.log10(np.maximum(v, 1e-14)); LOW = (F >= 80) & (F < 5000); MID = (F >= 800) & (F < 5500)
def after(P, n):
    if n + 1 >= len(P) or P[n + 1]['t0'] - P[n]['t1'] > .03: return 'pause'
    q = P[n + 1]['p']; return 'no voice' if q in VL else 'voice' if q in VC else 'open'
def join(x, P):
    S = spec(x); o = []
    for n, p in enumerate(P):
        if n and p['p'] in ('N', 'M', 'NG') and P[n - 1]['p'] in V and p['t0'] - P[n - 1]['t1'] < .02 and p['t1'] - p['t0'] > .03:
            T = lambda t: int(round(t * FS / HOP)); q = P[n - 1]; r = [p['p'], after(P, n)]
            for B in (LOW, MID):
                e = db(S[:, B].sum(1)); d = p['t1'] - p['t0']; N_ = db(S[T(p['t0'] + .2 * d):T(p['t1'] - .3 * d) + 1][:, B].sum(1).mean()); W = db(S[T(q['t0'] + .3 * (q['t1'] - q['t0'])):T(q['t1'] - .02) + 1][:, B].sum(1).mean()); a, b = T(p['t0'] - .04), min(T(p['t0'] + .04), len(e) - 6); j = e[a + 5:b + 5] - e[a:b]; r += [float(N_ - W), float(j.min()), float(j.max())]
            o.append(r)
    return o
def sounds(R, P):
    c = collections.defaultdict(list)
    for k, i, n, d, *v in R: c[k.rstrip('+-') + ' ' + after(P[i], n)].append(v[13]); c[k.rstrip('+-') + ' all'].append(v[13])
    return c
def reader(a): f, d = a; J = json.load(open(f)); s = os.path.basename(f)[:-5]; return s, sounds(J['sounds'], J['borders']), [j for i, P in J['borders'].items() for j in join(read(glob.glob(f'{d}/{s}/{i}.*')[0])[0], P)]
def mine(a): d, n, ids = a; O = {i: ours(f'{d}/{n}', i) for i in ids}; r = person(O); return n, sounds(r['sounds'], {i: P for i, (x, P) in O.items()}), [j for x, P in O.values() for j in join(x, P)]
if __name__ == '__main__':
    lev, rd, our, texts, out, *N = sys.argv[1:]; ids = [i for i in json.load(open(texts)) if os.path.exists(f'{our}/{N[0]}/{i}.wav')]
    with Pool(2) as p: A = p.map(reader, [(f, rd) for f in sorted(glob.glob(lev + '/[pl][0-9]*.json'))], 1); B = p.map(mine, [(our, n, ids) for n in N], 1)
    G = {p: collections.defaultdict(list) for p in 'pl'}; Jn = {p: [] for p in 'pl'}
    for s, c, j in A:
        for k, v in c.items(): G[s[0]][k] += v
        Jn[s[0]] += j
    O = {}; q = lambda v: np.quantile(v, [.05, .5, .95]).round(1)
    for k in sorted({k for n, c, j in B for k in c}):
        R = [q(G[p][k]) for p in 'pl' if len(G[p][k]) >= 12]
        if not R or k[0] == 'V' and k != 'V: all': continue
        line = '%-12s' % k + ' | '.join('%6.1f %6.1f %6.1f' % tuple(r) for r in R) + ' || '; bad = False
        for n, c, j in B:
            if len(c.get(k, [])) < 3: line += '%22s' % '-'; continue
            v = q(c[k]); w = max(v[0] - r[0] for r in R); w = min(v[0] - r[0] for r in R) if w > 0 else w; l = min(v[2] - r[2] for r in R); O.setdefault(n, {})[k] = [*v.tolist(), len(c[k]), round(float(w), 1), round(float(l), 1)]; b = w < -3 or l > 3; bad |= b; line += '%6.1f%6.1f%6.1f%s(%d)' % (*v, '*' if b else ' ', len(c[k]))
        print(line)
    print('forms:', N); print('\njoin of a nasal to the vowel before it: nasal less vowel, largest fall, largest rise in 20 ms; 80 to 5000 Hz, then 800 to 5500 Hz; 5, 50, 95 %')
    for w in ('pause', 'no voice', 'voice', 'open'):
        for n, L in [('VCTK', Jn['p']), ('LibriTTS', Jn['l'])] + [(n, j) for n, c, j in B]:
            v = np.array([r[2:] for r in L if r[1] == w])
            if len(v) >= 4: t = np.quantile(v, [.05, .5, .95], 0).round(1); O.setdefault('join ' + w, {})[n] = t.T.tolist(); print('%-9s %-18s %4d ' % (w, n, len(v)) + ' | '.join('%5.1f %5.1f %5.1f' % tuple(x) for x in t.T))
    json.dump(O, open(out, 'w'))
