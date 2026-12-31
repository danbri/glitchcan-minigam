"""How usual a word is, and what kind of word: from texts only, no sound.   python3 wordtable.py <out.json> <LibriTTS label folder> <text files of Common Voice sentences (CC0) ...>
For the most usual words: ln of the count, and numbers that say with which words it stands (left and right neighbour, singular value decomposition). Words with like use get like numbers: so names, verbs, days ... come apart without a hand-made list."""
import collections, json, pickle, re, sys, numpy as np
out, lab, files = sys.argv[1], sys.argv[2], sys.argv[3:]; N, C, D = 6000, 700, 10
S = [[w for _, _, w in v[0] if w] for v in pickle.load(open(lab + '/train-clean-100.pkl', 'rb')).values()]; a = sum(map(len, S))
for f in files: S += [re.findall(r"[a-z']+", l.lower()) for l in open(f, encoding='utf8')]
K = collections.Counter(w for s in S for w in s); W = [w for w, _ in K.most_common(N)]; at = {w: i for i, w in enumerate(W)}; M = np.zeros((N + 1, 2 * (C + 1)))
for s in S:
    i = [at.get(w, N) for w in s]; c = [min(k, C) for k in i]
    for j, k in enumerate(i): M[k, c[j - 1] if j else C] += 1; M[k, C + 1 + (c[j + 1] if j + 1 < len(i) else C)] += 1
p = M / M.sum(); pmi = np.log((p + 1e-9) / (p.sum(1, keepdims=True) @ p.sum(0, keepdims=True) + 1e-9)); pmi = np.maximum(0, pmi) * (M > 0); pmi *= np.minimum(1, M.sum(1, keepdims=True) / 200) ** .5
U, s, _ = np.linalg.svd(pmi, full_matrices=False); V = U[:, :D] * s[:D] ** .5; V -= V.mean(0); V /= V.std(0); V = np.clip(V, -3, 3)
near = lambda w: [W[i] for i in np.argsort(((V[:N] - V[at[w]]) ** 2).sum(1))[:8]]
for w in 'house monday quickly walked very seven john red'.split(): print(near(w))
t = sum(K.values()); L = {w: round(float(np.log10(K[w] / t * 1e6)), 2) for w in W}; json.dump(dict(words=W, log=[L[w] for w in W], rare=round(float(np.log10(np.mean([v for w, v in K.items() if w not in at]) / t * 1e6)), 2), code=V.round(2).tolist()), open(out, 'w')); print(t, 'words of text,', a, 'of LibriTTS; share of the words in the table', round(sum(K[w] for w in W) / t, 3))
