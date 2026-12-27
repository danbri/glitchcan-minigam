"""Shared parts of the melody training: data in the man's scale, kinds of ends (clusters), networks.   Used by cv.py, final.py."""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, pickle, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../pros')
KINDS = ['.', ',', 'list', 'yn', 'wh', 'tag', 'say']; NU = -7  # column of melodyFeatures that marks the nucleus
def load(corpus, man):
    C = pickle.load(open(corpus, 'rb')); M = pickle.load(open(man, 'rb')); s = M[0]['ssd']
    for o in C: o['y'] = np.clip(o['y'] * s / np.clip(o['ssd'], 2, 6), -12, 14); o['held'] = o['spk'] % 5 == 0; o['man'] = 0
    for o in M: o['held'] = o['val']; o['man'] = 1
    return C, M
def parts(o):
    """the stretches between two marks: [(kind, first syllable, nucleus, last syllable)]"""
    P = sorted({tuple(q['tp']) for q in o['syl']}); return [(k, a, a + int(np.argmax(o['x'][a:b + 1, NU])), b) for k, (a, b) in zip(o['kinds'], P)]
def tail(o, a, n, b, m=9):
    """[level before the nucleus, the end from the nucleus on in m points in time order]"""
    y = o['y']; T = y[n:b + 1].reshape(-1); return np.r_[np.median(y[a:n]) if n > a else y[a, 0], np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(T)), T)]
def endrise(y):
    """movement of the pitch at the end: last value minus the lowest value of the last two syllables (semitones), and the last value"""
    q = y[-2:].reshape(-1); return q[-1] - q.min(), q[-1]
def kmeans(X, k, seed=0, it=60):
    rng = np.random.default_rng(seed); best = None
    for _ in range(12):
        c = X[rng.choice(len(X), k, False)]
        for _ in range(it): a = ((X[:, None] - c[None]) ** 2).sum(2).argmin(1); c = np.array([X[a == j].mean(0) if (a == j).any() else c[j] for j in range(k)])
        e = ((X - c[a]) ** 2).sum()
        if best is None or e < best[0]: best = (e, c, a)
    c = best[1]; return c[np.argsort(c[:, -1])]
def assign(c, X): return ((X[:, None] - c[None]) ** 2).sum(2).argmin(1)
def guide(ct, a, n, b):
    """the typical end (one centre) as four values for each syllable a..b of the stretch, /3"""
    o = np.full((b - a + 1, 4), ct[0]); m = 4 * (b - n + 1); o[n - a:] = np.interp(np.arange(m) / (m - 1) * 8, np.arange(9), ct[1:]).reshape(-1, 4); return o / 3
def rows(D, c=None, man=None):
    """rows for the network; c: the typical ends (centres of the clusters). A stretch that is not '.' has its typical end as input: which one, and its values at the places of the syllable. man: 0 or 1 instead of the true mark of the speaker"""
    X = []; Y = []; W = []; K = 0 if c is None else len(c)
    for o in D:
        n = len(o['y']); k = np.zeros((n, K + 4 * (K > 0)), np.float32)
        if K:
            for kd, a, nu, b in parts(o):
                if kd != '.': j = assign(c, tail(o, a, nu, b)[None])[0]; k[a:b + 1, j] = 1; k[a:b + 1, K:] = guide(c[j], a, nu, b)
        X.append(np.c_[o['x'], np.full(n, o['man'] if man is None else man, np.float32), k]); Y.append(o['y'] / 3); W.append((o['ok'] + 1e-3) * (2.5 if o['man'] else 1.))
    return [np.concatenate(v).astype(np.float32) for v in (X, Y, W)]
