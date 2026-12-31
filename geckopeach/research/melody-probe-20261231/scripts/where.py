"""Where in the text is the gain of the language model? (question C)   python3 where.py <control arm> <arm with the language model>
For kinds of places that follow from the text only: part of all syllables, share explained by the control and by the other arm (height and movement), the gain in E with SE over readers, and the part of the whole gain that comes from there. Then the height of whole sentences."""
import re; from score import *
a, b = sys.argv[1:3]; s = Scores(); A, B = s.mix(a), s.mix(b); C = {}; names = None
STEM = lambda w: re.sub(r"('s|s|ed|ing)$", '', w.lower()); FOCUS = set('not never only even very too just also but no nor rather instead'.split())
for n in s.sets:
    D = s.D[n]; T = D.T; f = T.first; N = len(D.h); M = {}; put = lambda k: M.setdefault(k, np.zeros(N, bool)); last = {}
    for j, q in enumerate(T.S):
        u, v = f[j], f[j + 1]; of = np.array(q['of']); w = q['words']; k = D.kind[j]; func = np.array(q['func'])[of] > 0; r = q['reader'], q['id'].split('_')[1]; old = last.get(r, []); known = np.array([STEM(x) in old[-100:] for x in w]); last[r] = old + [STEM(x) for x in w]; foc = np.array([i > 0 and w[i - 1].lower() in FOCUS for i in range(len(w))]); acc = D.acc[u:v]; ends = np.array([bool(e) for e in q['ends']]); lastsyl = np.r_[of[1:] != of[:-1], True]; L = np.arange(v - u)
        put('small words')[u:v] = func; put('strong syllables, word not said in the last 100 words')[u:v] = acc & ~func & ~known[of]; put('strong syllables, word said before')[u:v] = acc & ~func & known[of]; put('word after not, only, even, but, never, very ...')[u:v] = foc[of] & ~func
        put('last syllable before a comma')[u:v] = lastsyl & ends[of] & (L < v - u - 1); c = np.flatnonzero(M['last syllable before a comma'][u:v]); z = np.zeros(v - u, bool); [z.__setitem__(slice(x + 1, x + 4), True) for x in c]; put('three syllables after a comma')[u:v] = z; put('first three syllables of a sentence')[u:v] = L < 3
        put('statement: last three syllables')[u:v] = (L >= v - u - 3) & (k == '.'); put('all in yes-or-no questions')[u:v] = k in ('yn', 'say'); put('all in questions with a question word')[u:v] = k == 'wh'; put('question: last three syllables')[u:v] = (L >= v - u - 3) & (k != '.')
        p = q['count'] >= 3; put('paragraph (3 or more): first sentence')[u:v] = p and q['index'] == 0; put('paragraph: middle')[u:v] = p and 0 < q['index'] < q['count'] - 1; put('paragraph: last')[u:v] = p and q['index'] == q['count'] - 1; put('sentence alone')[u:v] = q['count'] == 1; put('long sentence (over 30 syllables)')[u:v] = v - u > 30; put('short sentence (to 8 syllables)')[u:v] = v - u <= 8; put('all')[u:v] = True
    C[n] = M; names = list(M)
tot = None; V = {n: (s.D[n].hc[s.D[n].oh].var(), s.D[n].v[s.D[n].ov].var()) for n in s.sets}; allsyl = sum(s.D[n].oh.sum() for n in s.sets); R = {}
for k in names: R[k] = s.sums(A, pick={n: C[n][k] for n in s.sets}), s.sums(B, pick={n: C[n][k] for n in s.sets}), sum((s.D[n].oh & C[n][k]).sum() for n in s.sets)
SA = R['all'][0].sum(0); gain = lambda X, Y: ((X[..., 0] - Y[..., 0]) / SA[1] + (X[..., 2] - Y[..., 2]) / SA[3]) / 2; G = gain(R['all'][0].sum(0), R['all'][1].sum(0))
print(f'| place | syllables, % | height: `{a}`, `{b}` | movement | gain in E (SE) | part of the whole gain, % |\n|---|---|---|---|---|---|')
for k in ['all'] + [n for n in names if n != 'all']:
    X, Y, n = R[k]; x, y = share(X), share(Y); i = np.random.default_rng(0).integers(0, len(X), (500, len(X))); d = share(Y[i])[:, 2] - share(X[i])[:, 2]; print(f'| {k} | {100 * n / allsyl:.0f} | {x[0]:.3f}, {y[0]:.3f} | {x[1]:.3f}, {y[1]:.3f} | {y[2] - x[2]:+.4f} ({d.std():.4f}) | {100 * gain(X.sum(0), Y.sum(0)) / G:.0f} |')
# height of whole sentences
for arm in ('p', 'm', 'b+m+a', b):
    N = arm.replace('b+', 'r+p+h+').split('+'); O = {}
    for n in ['dev', *s.sets]:
        D = s.D[n]; w = D.oh.astype(float); c = np.maximum(np.bincount(D.i, w), 1e-9); m = lambda v: np.bincount(D.i, v * w) / c; g = np.array([t in D.T.who for t in D.T.reader]) & (c >= 4); y = m(D.h); r = D.T.reader; y = y - np.array([dict(zip(*(lambda u: (u, [y[g & (r == t)].mean() if (g & (r == t)).any() else 0 for t in u]))(np.unique(r))))[t] for t in r]); O[n] = np.c_[tuple(m(s.raw(q, n)[:, 2]) for q in N) + (np.ones(len(c)),)][g], y[g], r[g], np.array([D.kind[j] for j in np.flatnonzero(g)])
    X, y = O['dev'][:2]; w = np.linalg.solve(X.T @ X + 1e-3 * np.eye(X.shape[1]), X.T @ y); E = np.concatenate([(O[n][1] - O[n][0] @ w) ** 2 for n in s.sets]); Y = np.concatenate([O[n][1] for n in s.sets]) ** 2; r = np.unique(np.concatenate([O[n][2] for n in s.sets]), return_inverse=True)[1]; e, t = np.bincount(r, E), np.bincount(r, Y); i = np.random.default_rng(0).integers(0, len(e), (500, len(e))); print(f'height of the whole sentence, share: `{arm}` {1 - e.sum() / t.sum():.4f} ({(1 - e[i].sum(1) / t[i].sum(1)).std():.4f})')
