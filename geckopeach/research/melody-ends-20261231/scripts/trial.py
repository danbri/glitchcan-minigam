"""The trials on dev.clean, counted in the engine (dump.mjs) and with the readers' times (table).
  python3 trial.py share <table> <dump F> <dump M> <form,...>               share of ends that go up, by length: readers, today, forms
  python3 trial.py make <table> <mean.npy with -votes.npy> <out folder> <form,...>      -> <out>/<form>.npy for measures.py; questions as today"""
import json, os, sys, numpy as np; from tables import Table; from measures import kind; from forms import *; import ends
G = ((2, 4), (5, 8), (9, 15), (16, 30), (31, 999), (2, 999))
def one(y):
    l = y[-2:].reshape(-1); l = l[np.isfinite(l)]; e = y[-1][np.isfinite(y[-1])]
    return (l[-1] - l.min() >= 2, e[-1] - e[0], np.nanmean(y[-1]) - np.nanmean(np.nanmean(y, 1))) if len(l) >= 4 and len(e) > 1 else None
def dump(f):
    for l in open(f):
        q = json.loads(l)
        if q['m'] is not None and q['n'] == 0: yield q['id'], q, St([w[1] for w in q['words']], q['of'], q['accent'], q['p'], q['m'], (np.array(q['vote']) >= 2).mean())
if __name__ == '__main__':
    T = Table(sys.argv[2]); F = T.first
    if sys.argv[1] == 'share':
        N = sys.argv[5].split(',')
        for f, g, who in zip(sys.argv[3:5], 'FM', ('woman', 'man')):
            R = []
            for i, _, q in dump(f):
                j = int(i); a, b = F[j], F[j + 1]
                if b - a < 2 or T.g[j] != g: continue
                r = one(np.where(T.o[a:b] > 0, T.y[a:b], np.nan))
                if r: R.append((b - a, r, one(q.p), *[one(ends.make(n, q, who)) for n in N]))
            n = np.array([r[0] for r in R]); Y = np.array([r[1:] for r in R], float); H = ['readers', 'today', *N]
            for t, k in (('up by 2 or more, %', 0), ('movement in the last syllable', 1), ('last syllable less the mean', 2)):
                print(f'\n| {who}: {t} | ' + ' | '.join(H) + ' |\n|' + '---|' * (len(H) + 1))
                for lo, hi in G: s = (n >= lo) & (n <= hi); m = Y[s, :, k].mean(0) * (100 if k == 0 else 1); print(f'| {lo} to {hi} ({s.sum()}) | ' + ' | '.join(('%.0f' if k == 0 else '%+.1f') % v + ('' if k or x < 2 else ' **bad**' if v > m[0] + 6 or v < min(m[1], m[0] - 6) else '') for x, v in enumerate(m)) + ' |')
    else:
        m, out, N = np.load(sys.argv[3]), sys.argv[4], sys.argv[5].split(','); v = np.load(sys.argv[3][:-4] + '-votes.npy')[:, 0]; p = T.today('p'); os.makedirs(out, exist_ok=True); Y = {n: p.astype(np.float64).copy() for n in N}
        for j, s in enumerate(T.S):
            a, b = F[j], F[j + 1]
            if kind(s) != '.' or b - a < 2 or T.g[j] not in 'FM': continue
            q = St(s['ends'], s['of'], T.accent[a:b], p[a:b], m[a:b], v[j])
            for n in N: Y[n][a:b] = ends.make(n, q, 'woman' if T.g[j] == 'F' else 'man')
        for n in N: np.save(f'{out}/{n}.npy', Y[n].astype(np.float32))
        print(N, len(p))
