"""Wrong words, own count and paired differences.   python3 count.py <words.json> <texts.json> <a:b,...>      a, b: names in the file. Standard error over the sentences; also over sentences and noises of the engine apart; share of 4000 random draws of the sentences over +1.0."""
import json, sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../clear-words-20261231/scripts'); from words import clean
J, T = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); N = ['Whisper', 'Parakeet', 'Zipformer', 'Moonshine', 'Canary']; rng = np.random.default_rng(0)
def wrong(t, h): # edit distance; a pair of words written as one is right
    n, m = len(t), len(h); D = np.full((n + 1, m + 1), 99.); D[:, 0] = range(n + 1); D[0] = range(m + 1)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            c = [D[i-1, j-1] + (t[i-1] != h[j-1]), D[i-1, j] + 1, D[i, j-1] + 1]
            if i > 1 and t[i-2] + t[i-1] == h[j-1]: c.append(D[i-2, j-1])
            if j > 1 and h[j-2] + h[j-1] == t[i-1]: c.append(D[i-1, j-2])
            D[i, j] = min(c)
    return min(D[n, m], n)
def table(n, clear=False):
    I = list(T); C = [c for c in sorted(J[n][I[0]]) if (c == 'clear') == clear]; return np.array([[[wrong(clean(T[i]), clean(h or '')) for h in J[n][i][c]] for c in C] for i in I]), C
w = np.array([len(clean(t)) for t in T.values()]); R = {}
for p in sys.argv[3].split(','):
    ab = p.split(':')
    if any(n not in J or len(J[n]) < len(T) for n in ab): print(p, 'not complete'); continue
    for n in ab:
        if n not in R: R[n], C = table(n); print('%-12s %.1f %% wrong |' % (n, 100 * R[n].mean((1, 2)).sum() / w.sum()), ' '.join('%s %.1f' % (N[k], 100 * R[n][:, :, k].mean(1).sum() / w.sum()) for k in range(R[n].shape[2])))
    d = R[ab[0]] - R[ab[1]]; e = d.mean((1, 2)); s = lambda e: '%+.2f (%.2f)' % (100 * e.sum() / w.sum(), 100 * e.std(ddof=1) / len(e) ** .5 / w.mean()); b = [100 * e[k].sum() / w[k].sum() for k in rng.integers(0, len(e), (4000, len(e)))]
    q = {}
    for j, c in enumerate(C): q.setdefault(c.split('_')[0], []).append(j)
    print('   ', p, s(e), 'draws over +1.0: %.0f %%' % (100 * np.mean(np.array(b) > 1)), '|', ' '.join(N[k] + ' ' + s(d[:, :, k].mean(1)) for k in range(d.shape[2])), '|', ' '.join(k + ' ' + s(d[:, v].mean((1, 2))) for k, v in q.items()))
    c = [table(n, True)[0] for n in ab]; print('    in quiet', *['%.2f' % (100 * x.mean((1, 2)).sum() / w.sum()) for x in c])
