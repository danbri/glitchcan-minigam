"""Wrong words from the texts of hear.py.   python3 words.py table <heard.json> <texts.json,texts.json> <name> <against> [names ...]     and   python3 words.py sounds <heard.json> <texts> <name> <against>
table: wrong words in % for each kind, level and recogniser; then each name minus <against>, points, with the standard error (sentences by lot, 4,000 times, paired). A sentence has at most as many wrong words as words.
sounds: for each kind of sound the part (%) that was not heard, both forms, and the difference: wrong words against what was heard, sound by sound. CMUDICT: the file of CMUdict, for the sounds."""
import json, os, re, sys, numpy as np
NUM = dict(zip('0 1 2 3 4 5 6 7 8 9 10 11 12 13 20 30 40 50 60'.split(), 'zero one two three four five six seven eight nine ten eleven twelve thirteen twenty thirty forty fifty sixty'.split())); SAME = dict(harbor='harbour', neighbor='neighbour', neighbors='neighbours', favorite='favourite', check='cheque', theater='theatre', mr='mister', okay='ok', cozy='cosy', favorites='favourites', records='records', gray='grey', jewelry='jewellery', eleventh='eleventh'); SAME |= {'4:30': 'half past four'}
def clean(s): return [v for u in re.sub(r"[^a-z0-9' ]", ' ', s.lower().replace('’', "'").replace('-', ' ')).replace("'", '').split() for v in SAME.get(u, NUM.get(u, u)).split()]
def align(a, b, cost=lambda x, y: float(x != y)):
    D = np.zeros((len(a) + 1, len(b) + 1)); D[:, 0] = np.arange(len(a) + 1); D[0] = np.arange(len(b) + 1)
    for i, x in enumerate(a, 1):
        for j, y in enumerate(b, 1): D[i, j] = min(D[i - 1, j - 1] + cost(x, y), D[i - 1, j] + 1, D[i, j - 1] + 1)
    i, j = len(a), len(b); P = []
    while i or j:
        if i and j and abs(D[i, j] - D[i - 1, j - 1] - cost(a[i - 1], b[j - 1])) < 1e-9: i -= 1; j -= 1; P.append((i, j))
        elif i and abs(D[i, j] - D[i - 1, j] - 1) < 1e-9: i -= 1; P.append((i, None))
        else: j -= 1; P.append((None, j))
    return D[-1, -1], P[::-1]
REC = ('Whisper', 'Parakeet')
def load(f, texts): J = json.load(open(f)); T = {}; [T.update(json.load(open(t))) for t in texts.split(',')]; return J, T
def wrong(J, T, n, cells=None):
    """sentences x cells x 2 -> wrong words, words"""
    ids = [i for i in T if i in J[n]]; C = cells or sorted(J[n][ids[0]]); return ids, C, np.array([[[min(align(clean(T[i]), clean(h))[0], len(clean(T[i]))) for h in J[n][i][c]] for c in C] for i in ids]), np.array([len(clean(T[i])) for i in ids])
LOT = lambda n: np.random.default_rng(0).integers(0, n, (4000, n))
GROUPS = [('all in noise', lambda c: c != 'clear_99_5')] + [(k, (lambda k: lambda c: c.startswith(k))(k)) for k in ('many', 'white', 'pink', 'room')] + [(f'{q} dB', (lambda q: lambda c: f'_{q}_' in c)(q)) for q in (-2, 0, 3)] + [('clear', lambda c: c == 'clear_99_5')]
KIND = {**{p: 'S SH CH' for p in 'S SH CH'.split()}, 'F': 'F TH', 'TH': 'F TH', 'HH': 'HH', **{p: 'P T K' for p in 'P T K'.split()}, **{p: 'B D G' for p in 'B D G JH'.split()}, **{p: 'V DH Z' for p in 'V DH Z ZH'.split()}, **{p: 'M N NG' for p in 'M N NG'.split()}, **{p: 'L R W Y' for p in 'L R W Y'.split()}}
if __name__ == '__main__':
    what, f, texts, name, against, *more = sys.argv[1:]; J, T = load(f, texts)
    if what == 'table':
        N = [against, name, *more]; cells = sorted(set.intersection(*[set(J[n][i]) for n in N for i in J[n]])); R = {n: wrong(J, T, n, cells) for n in N}; ids = R[N[0]][0]; assert all(R[n][0] == ids for n in N); w = R[N[0]][3]; L = LOT(len(ids)); print(len(ids), 'sentences,', w.sum(), 'words,', len(cells), 'cells'); G_ = [(g, [k for k, c in enumerate(cells) if q(c)]) for g, q in GROUPS]; G_ = [g for g in G_ if g[1]]
        print('| form | ' + ' | '.join(g for g, _ in G_) + ' | Whisper, noise | Parakeet, noise |\n|' + '---|' * (len(G_) + 3))
        P = lambda x, k, r=(0, 1): x[:, k][:, :, list(r)].mean((1, 2)) * 1.
        rows = [(k, (0, 1)) for _, k in G_] + [(G_[0][1], (0,)), (G_[0][1], (1,))]
        for n in N: print(f'| `{n}` | ' + ' | '.join('%.1f' % (100 * P(R[n][2], k, r).sum() / w.sum()) for k, r in rows) + ' |')
        for n in N[1:]: print(f'| `{n}` - `{against}` | ' + ' | '.join('%+.1f (%.1f)' % (100 * d.sum() / w.sum(), (100 * d[L].sum(1) / w[L].sum(1)).std()) for d in (P(R[n][2], k, r) - P(R[against][2], k, r) for k, r in rows)) + ' |')
    else:
        D = {}
        for l in open(os.environ['CMUDICT'], encoding='latin1'):
            if l[:1].isalpha(): q = l.split(); D.setdefault(re.sub("[^a-z]", '', q[0].split('(')[0].lower()), [re.sub(r'\d', '', p) for p in q[1:]])
        kind = lambda p: KIND.get(p, 'vowels'); cost = lambda x, y: 0. if x == y else .7 if kind(x) == kind(y) else 1.; ids = [i for i in T if i in J[name]]; K = list(dict.fromkeys(KIND.values())) + ['vowels']; M = {}; C = set.intersection(*[set(J[n][i]) for n in (against, name) for i in ids]) - {'clear_99_5'}
        for n in (against, name):
            m = np.zeros((len(ids), len(K), 2)); lost = 0
            for a, i in enumerate(ids):
                t = clean(T[i])
                for c in C:
                    for h in J[n][i][c]:
                        h = clean(h); _, P = align(t, h); P.append((-1, -1)); A, B = [], []
                        for x, y in P:
                            if x is not None and y is not None and (x < 0 or t[x] == h[y]):
                                if A:
                                    if all(q in D for q in [t[u] for u in A] + [h[u] for u in B]):
                                        r = sum((D[t[u]] for u in A), []); s = sum((D[h[u]] for u in B), [])
                                        for u, v in align(r, s, cost)[1]:
                                            if u is not None: m[a, K.index(kind(r[u]))] += [v is None or r[u] != s[v], 1]
                                    else: lost += 1
                                    A, B = [], []
                                if x >= 0:
                                    for q in D.get(t[x], []): m[a, K.index(kind(q)), 1] += 1
                            else: A += [x] * (x is not None); B += [y] * (y is not None)
            M[n] = m; print(n, 'places left out (word without sounds):', lost)
        L = LOT(len(ids)); q = lambda m: 100 * m[..., 0].sum(-1) / m[..., 1].sum(-1); print(f'| sounds | `{against}` | `{name}` | difference (standard error) |\n|---|---|---|---|')
        for k, g in enumerate(K): a, b = M[against][:, k], M[name][:, k]; print('| %s | %.1f | %.1f | %+.1f (%.1f) |' % (g, q(a), q(b), q(b) - q(a), (q(b[L]) - q(a[L])).std()))
