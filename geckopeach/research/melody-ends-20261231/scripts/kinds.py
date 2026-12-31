"""Which statements go up? Readers, today and `vote`, in plain single sentences (ARCTIC) and in statements of dev.clean with and without "he said".   python3 kinds.py <arctic table> <folder with p-vote of arctic> <dev table> <dump F> <dump M>"""
import re, sys, numpy as np; from trial import *
A = Table(sys.argv[1]); F = A.first; y = A.same(np.load(sys.argv[2] + '/vote.npy')); p = A.same(A.today('p')); f = lambda v: '%.0f (%.0f)' % (100 * np.mean(v), 100 * np.std(v) / len(v) ** .5)
for g, w in (('F', 'women'), ('M', 'men')):
    R = [[one(np.where(A.o[a:b] > 0, v[a:b], np.nan)) for v in (A.y, p, y)] for a, b, s in zip(F[:-1], F[1:], A.g) if s == g]; R = np.array([[v[0] for v in r] for r in R if all(r)]); print(f'ARCTIC, {w}, {len(R)} plain sentences, times of the readers: up by 2, %: readers {f(R[:, 0])}, today {f(R[:, 1])}, vote {f(R[:, 2])}')
T = Table(sys.argv[3]); F = T.first; SAID = 'said replied answered asked cried explained returned exclaimed whispered suggested murmured remarked observed added declared shouted muttered continued repeated demanded thought'.split()
for d, w, who in (sys.argv[4], 'women', 'woman'), (sys.argv[5], 'men', 'man'):
    R = []
    for i, q, s in dump(d):
        a, b = F[int(i)], F[int(i) + 1]; r = one(np.where(T.o[a:b] > 0, T.y[a:b], np.nan)) if b - a > 1 else None
        if r: W = [x[0].lower() for x in q['words']]; R.append((any(x in SAID for x in W[-8:]), any(x in ('i', 'you', 'my', 'your', 'me') for x in W), b - a, r[0], one(s.p)[0], one(ends.make('vote', s, who))[0]))
    R = np.array(R, float)
    for t, k in (('with "said ..." in the last eight words', R[:, 0] == 1), ('without', R[:, 0] == 0), ('without, no I or you, 6 to 20 syllables', (R[:, 0] == 0) & (R[:, 1] == 0) & (R[:, 2] > 5) & (R[:, 2] < 21))): print(f'dev.clean, {w}, our times, {t} ({k.sum()}): readers {f(R[k, 3])}, today {f(R[k, 4])}, vote {f(R[k, 5])}')
