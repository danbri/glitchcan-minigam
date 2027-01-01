# A small network: letters -> sounds, from the end of the word to its start. One layer of H numbers.   python3 -I lts-fit.py <al.pkl> <out.npz> <H> <rounds> [all: no test words kept apart]
import sys, pickle, re, time
import numpy as np, scipy.sparse as sp
al, out, H, rounds = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
words, answers = pickle.load(open(al, 'rb')); A = len(answers); aid = {a: i for i, a in enumerate(answers)}
SIDE = 5; NL = (2 * SIDE + 1) * 27; NA = 3 * (A + 1); IN = NL + NA + 2 + 6 + 4
vowel = [any(x[-1].isdigit() for x in a) for a in answers]; main = [any(x.endswith('1') for x in a) for a in answers]
VL = re.compile('[aeiouy]+')
def letters(w):  # for each letter: the rows of its neighbours, and how many groups of vowel letters stand before it
    c = [26] * SIDE + [ord(x) - 97 for x in w] + [26] * SIDE; r = []
    for i in range(len(w)): r.append([27 * k + c[i + k] for k in range(2 * SIDE + 1)] + [NL + NA + 2 + min(5, len(VL.findall(w[:i])))])
    return r
def after(prev, stressed, count): return [NL + k * (A + 1) + prev[k] for k in range(3)] + [NL + NA + stressed, NL + NA + 8 + min(3, count)]
def rows(w, a):
    L = letters(w); prev, st, n = [A, A, A], 0, 0; X, Y = [], []
    for i in range(len(w) - 1, -1, -1):
        y = aid[a[i]]; X.append(L[i] + after(prev, st, n)); Y.append(y)
        prev = [y] + prev[:2]; st |= main[y]; n += vowel[y]
    return X, Y
R = np.random.default_rng(1); order = R.permutation(len(words)); test = [words[i] for i in order[:3000]]; learn = [words[i] for i in order[0 if sys.argv[5:] else 3000:]]
t0 = time.process_time(); X, Y = [], []
for w, a in learn:
    x, y = rows(w, a); X += x; Y += y
X = np.array(X, np.int32); Y = np.array(Y); K = X.shape[1]; print(len(Y), 'letters', IN, 'inputs', f'{time.process_time() - t0:.0f} s')
W = [R.normal(0, .1, (IN, H)).astype('f'), np.zeros(H, 'f'), R.normal(0, .1, (H, A)).astype('f'), np.zeros(A, 'f')]
m = [np.zeros_like(w) for w in W]; v = [np.zeros_like(w) for w in W]; B = 512; steps = rounds * (len(Y) // B); t = 0
ptr = np.arange(0, B * K + 1, K); ones = np.ones(B * K, 'f')
def say(w, W):
    L = letters(w); prev, st, n = [A, A, A], 0, 0; o, P = [], []
    for i in range(len(w) - 1, -1, -1):
        h = np.maximum(W[0][L[i] + after(prev, st, n)].sum(0) + W[1], 0); z = h @ W[2] + W[3]
        y = int(z.argmax()); o.append(y); P.append(z)
        prev = [y] + prev[:2]; st |= main[y]; n += vowel[y]
    return o[::-1]
def check(W):
    s = p = 0; miss = []
    for w, a in test:
        o = [x for y in say(w, W) for x in answers[y]]; g = [x for q in a for x in q]
        same = re.sub('[02]', '', ' '.join(o)) == re.sub('[02]', '', ' '.join(g)); bare = re.sub(r'\d', '', ' '.join(o)) == re.sub(r'\d', '', ' '.join(g))
        s += same; p += bare
        if not same: miss.append((w, ' '.join(o)))
    return f'words right: sounds {p / len(test):.3f}, and main stress {s / len(test):.3f}', miss
for r in range(rounds):
    q = R.permutation(len(Y))[: (len(Y) // B) * B].reshape(-1, B); loss = 0
    for b in q:
        t += 1; lr = .003 * (1 - t / (steps + 1)) + 2e-5
        x = sp.csr_matrix((ones, X[b].ravel(), ptr), shape=(B, IN))
        h0 = x @ W[0] + W[1]; h = np.maximum(h0, 0); z = h @ W[2] + W[3]; z -= z.max(1, keepdims=True); p = np.exp(z); p /= p.sum(1, keepdims=True)
        loss -= np.log(p[np.arange(B), Y[b]] + 1e-9).mean(); p[np.arange(B), Y[b]] -= 1; p /= B
        gh = (p @ W[2].T) * (h0 > 0); G = [np.asarray(x.T @ gh), gh.sum(0), h.T @ p, p.sum(0)]
        for i, g in enumerate(G):
            m[i] += .1 * (g - m[i]); v[i] += .001 * (g * g - v[i])
            W[i] -= lr * (m[i] / (1 - .9 ** t)) / (np.sqrt(v[i] / (1 - .999 ** t)) + 1e-8)
    if r % 3 == 2 or r == rounds - 1: print(r, f'{loss / len(q):.3f}', check(W)[0], f'{time.process_time() - t0:.0f} s', flush=True)
np.savez(out, *W); pickle.dump(answers, open(out + '.answers', 'wb')); print(check(W)[1][:60])
