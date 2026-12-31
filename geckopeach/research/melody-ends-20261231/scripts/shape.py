"""Short statements: the mean height of each syllable, readers and forms, for 2, 3 and 4 syllables (semitones round the middle of the person).   python3 shape.py <table> <dump F> <dump M> <form,...>"""
import sys, numpy as np; from tables import Table; from trial import *
T = Table(sys.argv[1]); F = T.first; N = sys.argv[4].split(',')
for f, who in zip(sys.argv[2:4], ('woman', 'man')):
    A = {}
    for i, _, q in dump(f):
        j = int(i); a, b = F[j], F[j + 1]
        if 2 <= b - a <= 4 and b - a == q.n and len(q.ends) < 4: A.setdefault(b - a, []).append([np.where(T.o[a:b] > 0, T.y[a:b], np.nan), q.p, *[ends.make(n, q, who) for n in N]])
    C = {n: np.array([np.nanmean(np.array([r[k] for r in v]).reshape(len(v), -1), 0) for k in range(len(N) + 2)]) for n, v in A.items()}; print(who, 'RMS error of the mean curves, 2, 3, 4 syllables, all: ' + ' | '.join('%s %s' % (h, ' '.join('%.1f' % v for v in [((C[n][k + 1] - C[n][0]) ** 2).mean() ** .5 for n in (2, 3, 4)] + [np.mean([((C[n][k + 1] - C[n][0]) ** 2).mean() for n in (2, 3, 4)]) ** .5])) for k, h in enumerate(('today', *N))))
    for n, v in sorted(A.items()):
        for k, h in enumerate(('readers', 'today', *N)): y = np.array([r[k] for r in v]); m = np.nanmean(y.reshape(len(y), -1), 0).reshape(-1, 4); print(f'{who} {n} syllables ({len(v)}) {h:9s}', ' | '.join(' '.join('%+5.1f' % x for x in s) for s in m), '  mean %+.1f' % m.mean())
