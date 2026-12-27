"""Variation of voices with four seeds, by the measures of vary/own.py (level SD of the vowels, speed of the pitch), with a bootstrap over the texts.   python3 var4.py <control> <name> ..."""
import sys, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; sys.argv = ['own.py', '-']; sys.path[:0] = [H + '/../vary']; import own as O
E = '/home/user/wt-diff-dl/join2/e/'
def one(q):
    p, t, l, g = q; v = np.isin(p, O.VOW) & np.isfinite(l)
    if v.sum() < 3: return None
    e = np.array([a - O.ml[z] for a, z in zip(l[v], np.array(p)[v])]); s = O.speed(g, np.isfinite(g)); return ((e - e.mean()) ** 2).sum(), v.sum() - 1, s.mean() if len(s) else np.nan
def voice(n):
    R = [O.voice(f'{E}{n}/s{s}') for s in range(4)]; o = {}
    for i in R[0]:
        z = [one(r[i]) for r in R]
        if all(z): o[i] = np.nanmean(z, 0)
    return o
st = lambda M, k: np.array([np.sqrt(M[k, 0].sum() / M[k, 1].sum()), np.nanmean(M[k, 2])])
D = {n: voice(n) for n in A}; I = sorted(set.intersection(*[set(d) for d in D.values()])); M = {n: np.array([d[i] for i in I]) for n, d in D.items()}; g = np.random.default_rng(1); J = [g.integers(0, len(I), len(I)) for _ in range(2000)]
P = np.array([z for z in map(one, O.T.values()) if z]); print('the man, %d training sentences: level %.2f dB, speed %.1f semitones/s' % (len(P), *st(P, np.arange(len(P)))))
B = np.array([st(M[A[0]], j) for j in J])
for n in A: q = st(M[n], np.arange(len(I))); d = np.array([st(M[n], j) for j in J]); z = q - st(M[A[0]], np.arange(len(I))); print('%-8s n %d  level %.2f +- %.2f (%+.2f +- %.2f)   speed %.1f +- %.1f (%+.1f +- %.1f)' % (n, len(I), q[0], d[:, 0].std(), z[0], (d - B)[:, 0].std(), q[1], d[:, 1].std(), z[1], (d - B)[:, 1].std()))
