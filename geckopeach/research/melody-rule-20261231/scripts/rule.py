"""A correction of the present melody by position in the sentence, no chance (../README.md, section 3).
Module: positions(Table) -> names, X (rows x 4 points x positions); fit(...); corrected(...)."""
import numpy as np; from measures import kind
def parts(q, limit=2):
    """syllables of a sentence -> list of (first, last) of the pieces between commas"""
    of, ends = q['of'], q['ends']; cut = [z for z in range(len(of) - 1) if of[z] != of[z + 1] and ends[of[z]] == ',']; return list(zip([0] + [z + 1 for z in cut], cut + [len(of) - 1]))
SLOPE = np.array([-.5, -1 / 6, 1 / 6, .5]) # movement inside a syllable: 1 = one semitone from its first to its last point
def positions(T, more=()):
    """names, X[rows, 4, k], use (rows of statements), sentence kinds"""
    N = ['start 1', 'start 2', 'start 3', 'after comma 1', 'after comma 2', 'after comma 3', 'before comma 1', 'before comma 2', 'end 1', 'end 2', 'end 3', 'line', 'line of a part', 'comma: movement', 'end: movement', 'end 2: movement', 'strong', 'strong: movement', 'other: movement', *more]
    X = np.zeros((len(T.y), 4, len(N)), np.float32); use = np.zeros(len(T.y), bool); at = {n: k for k, n in enumerate(N)}; K = [kind(q) for q in T.S]
    for j, q in enumerate(T.S):
        a, b = T.first[j], T.first[j + 1]; n = b - a
        if K[j] != '.' or n < 2: continue
        use[a:b] = True; P = parts(q); lists = len(P) > 2 and sum(v - u + 1 <= 6 for u, v in P[1:]) >= 2
        def put(name, z, v, only=None):
            if name in at and 0 <= z < n: X[a + z, :, at[name]] += v
        for k in range(3): put(f'start {k + 1}', k, 1); put(f'end {k + 1}', n - 1 - k, 1)
        X[a:b, :, at['line']] = np.linspace(-.5, .5, n)[:, None]
        for c, (u, v) in enumerate(P):
            if v > u and len(P) > 1: X[a + u:a + v + 1, :, at['line of a part']] = np.linspace(-.5, .5, v - u + 1)[:, None]
            if c:
                for k in range(min(3, v - u + 1)): put(f'after comma {k + 1}', u + k, 1); put(f'long: after comma {k + 1}', u + k, min(n, 40) / 20 - 1); put(f'list: after comma {k + 1}', u + k, lists)
            if c < len(P) - 1:
                for k in range(min(2, v - u + 1)): put(f'before comma {k + 1}', v - k, 1); put(f'list: before comma {k + 1}', v - k, lists)
                put('comma: movement', v, SLOPE); put('list: comma: movement', v, SLOPE * lists)
        put('end: movement', n - 1, SLOPE); put('end 2: movement', n - 2, SLOPE); s = T.accent[a:b]; X[a:b, :, at['strong']] = s[:, None]; X[a:b, :, at['strong: movement']] = s[:, None] * SLOPE; X[a:b, :, at['other: movement']] = (~s)[:, None] * SLOPE
        long = min(n, 40) / 20 - 1 # -1 very short, 0 = 20 syllables, 1 = 40 or more
        for k in range(3): put(f'long: start {k + 1}', k, long); put(f'long: end {k + 1}', n - 1 - k, long)
        put('long: end: movement', n - 1, SLOPE * long); put('strong: end 1', n - 1, s[-1]); put('strong: end: movement', n - 1, SLOPE * s[-1])
        if 'long: line' in at: X[a:b, :, at['long: line']] = np.linspace(-.5, .5, n)[:, None] * long
        if q['count'] >= 3:
            f, l = q['index'] == 0, q['index'] == q['count'] - 1
            if 'paragraph: first' in at: X[a:b, :, at['paragraph: first']] = f
            if 'paragraph: last' in at: X[a:b, :, at['paragraph: last']] = l
            for k in range(2): put('paragraph: end of the last', n - 1 - k, l)
            for k in range(4): put('paragraph: start of the first', k, f)
    return N, X, use, K
def weights(T, use, J=None):
    """each reader the same weight; only places where the pitch was measured"""
    r = T.reader[T.i]; w = T.o * use[:, None]; 
    for n in np.unique(r):
        k = r == n; s = w[k].sum(); w[k] *= 0 if s < 200 or (J is not None and n not in J) else 1 / s
    return w / w.sum()
def fit(X, d, w, ridge=1e-4):
    """d = reader less ours (semitones), a sentence-free constant is taken with it -> numbers (k), constant"""
    k = w.reshape(-1) > 0; A = np.c_[X.reshape(-1, X.shape[-1])[k], np.ones(k.sum())].astype(float); v = w.reshape(-1)[k].astype(float); G = (A * v[:, None]).T @ A; G[np.arange(len(G) - 1), np.arange(len(G) - 1)] += ridge; c = np.linalg.solve(G, (A * v[:, None]).T @ d.reshape(-1)[k]); return c[:-1], c[-1]
def explained(X, d, w, c, c0):
    k = w > 0; m = (w * d).sum() / w.sum(); e = d - X @ c - c0; return 1 - (w * e ** 2)[k].sum() / (w * (d - m) ** 2)[k].sum()
def corrected(T, y, X, use, C, amount, spread=True):
    """C: sex -> numbers. The spread over all statements stays."""
    out = y.copy(); g = T.g[T.i]; F = {}
    for q in 'FM':
        k = use & (g == q); o = T.o[k] > 0; v = y[k]; u = v + amount * (X[k] @ C[q]).astype(np.float32); m, n = v[o].mean(), u[o].mean(); f = v[o].std() / u[o].std() if spread else 1; out[k] = m + f * (u - n); F[q] = (float(f), float(n - m))
    return out, F
