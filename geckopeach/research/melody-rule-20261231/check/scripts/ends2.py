"""How do statements end? Share that goes up by 2 semitones or more at the end (last point less the lowest of the last two syllables), over 1 inside the last syllable, over the middle; by length; readers and ours on the same sentences.
  python3 ends2.py texts <table> <texts.json>                      the statements that are alone in their utterance, for points2.mjs
  python3 ends2.py table <table> name=<npy> ...                    melodies for the times of the readers; all statements
  python3 ends2.py engine <table> <points.json>                    the engine with its own times"""
import json, sys, warnings, numpy as np; warnings.simplefilter('ignore'); from tables import Table; from measures import kind
T = Table(sys.argv[2]); F = T.first; G = ((2, 4), (5, 8), (9, 15), (16, 30), (31, 99)); ok = [T.g[j] in 'FM' and kind(q) == '.' and F[j + 1] - F[j] >= 2 for j, q in enumerate(T.S)]
def one(y):
    l = y[-2:].reshape(-1); l = l[np.isfinite(l)]; e = y[-1][np.isfinite(y[-1])]
    return (l[-1] - l.min() >= 2, e[-1] - e[0] > 1, np.nanmean(y[-1]) > np.nanmean(np.nanmean(y, 1))) if len(l) >= 4 and len(e) > 1 else None
real = lambda j: one(np.where(T.o[F[j]:F[j + 1]] > 0, T.y[F[j]:F[j + 1]], np.nan))
def show(g, t, R, base):
    d = {n: np.array([v[n] for v in R], float) for n in R[0]}; f = lambda b: '%4.1f (%.1f)' % (100 * b.mean(), 100 * b.std() / len(b) ** .5)
    for n, v in d.items(): x = v[:, 0] - d[base][:, 0]; print(f"| {'women' if g == 'F' else 'men'}, {t} syllables ({len(v)}) | {n} | {f(v[:, 0])} | {f(v[:, 1])} | {f(v[:, 2])} | {100 * x.mean():+.1f} ({100 * x.std() / len(x) ** .5:.1f}) |")
H = '| | | up by 2 or more, % | last syllable rises over 1, % | ends over the middle, % | up by 2, less readers |\n|---|---|---|---|---|---|'
if sys.argv[1] == 'texts':
    n = {}; [n.setdefault(q['id'], []).append(j) for j, q in enumerate(T.S)]; O = {}
    for i, J in n.items():
        if len(J) == 1 and ok[J[0]] and real(J[0]): q = T.S[J[0]]; O[f'{J[0]}'] = ' '.join(w + e for w, e in zip(q['words'], q['ends']))
    print(len(O)); json.dump(O, open(sys.argv[3], 'w'))
elif sys.argv[1] == 'table':
    Y = dict(readers=T.y, **{a.split('=')[0]: np.load(a.split('=')[1]) for a in sys.argv[3:]}); print(H)
    for g in 'FM':
        for lo, hi in (*G, (2, 99)):
            R = []
            for j in range(len(T.S)):
                if T.g[j] == g and ok[j] and lo <= F[j + 1] - F[j] <= hi: v = {n: one(np.where(T.o[F[j]:F[j + 1]] > 0, y[F[j]:F[j + 1]], np.nan)) for n, y in Y.items()}; R += [v] if all(v.values()) else []
            show(g, f'{lo} to {hi}', R, 'readers')
else:
    P = json.load(open(sys.argv[3])); print(H)
    for g in 'FM':
        W = [p for p in P if (p[0] == 'w') == (g == 'F')]
        for lo, hi in (*G, (2, 99)):
            R = []
            for i in P[W[0]]:
                j = int(i)
                if T.g[j] == g and lo <= F[j + 1] - F[j] <= hi and all(len(P[p].get(i, [])) == 1 and len(P[p][i][0]['y']) > 1 for p in W): R.append(dict(readers=real(j), **{p: one(np.array(P[p][i][0]['y'])) for p in W}))
            show(g, f'{lo} to {hi}', R, 'readers')
