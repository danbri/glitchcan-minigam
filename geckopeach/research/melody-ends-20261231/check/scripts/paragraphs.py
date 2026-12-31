"""Paragraphs (tests E, F): how many have an end that differs clearly from today; runs of ends; the join to the next sentence; the middle of statements.   python3 paragraphs.py <points F> <points M> [<table>]      with the table also the readers"""
import json, sys, numpy as np
def rise(y): l = np.asarray(y, float)[-2:].ravel(); l = l[np.isfinite(l)]; return l[-1] - l.min() if len(l) > 3 else np.nan
f = lambda v: '%.0f (%.0f)' % (100 * np.mean(v), 100 * np.std(v) / max(1, len(v)) ** .5)
def shape(y, J, I): # J: joins, I: insides of one statement
    m = np.nanmean(y, 1)
    if len(m) > 9: k = m[3:-3]; s = np.abs(np.diff(k)); I.append((np.nanstd(k), np.nanmean(s), np.nanmax(s) if np.isfinite(s).any() else np.nan, np.nanmean(np.nanmax(y[3:-3], 1) - np.nanmin(y[3:-3], 1)), np.nanmax(m[-3:]) - np.nanmean(m) if np.isfinite(m[-3:]).any() else np.nan))
OUT = {}
for g, file, new, old in (('F', sys.argv[1], 'womanends', 'womanask2'), ('M', sys.argv[2], 'manends', 'manask2')):
    P = json.load(open(file)); R = []; RUN = {new: [], old: []}; J = {new: [], old: []}; I = {new: [], old: []}; places = {new: {}, old: {}}
    for i in P[new]:
        A, B = P[new][i], P[old][i]; D = []
        for x, y in zip(A, B):
            if x['end'] == '?' or len(x['y']) < 2: continue
            a, b = np.array(x['y']), np.array(y['y']); d = np.abs(a - b)
            D.append((d[-1].max() >= 3, ((a - b) ** 2).mean(1).max() ** .5 >= 3, rise(a) >= 2 and rise(b) < 2, rise(a) >= 2 and rise(b) < 2 and a[-1, 3] - b[-1, 3] >= 3))
        if len(D) >= 4: R.append((len(D), *np.array(D).any(0), *np.array(D).sum(0)))
        for n, S in ((new, A), (old, B)):
            up = [rise(s['y']) >= 2 for s in S if s['end'] != '?' and len(s['y']) > 1]; RUN[n].append(up)
            for z, s in enumerate(S):
                if s['end'] != '?': shape(np.array(s['y']), None, I[n])
                if z and s['end'] != '?' and S[z - 1]['end'] != '?': J[n].append(np.mean(np.array(s['y'])[:3]) - np.mean(np.array(S[z - 1]['y'])[-2:]))
    R = np.array(R, float); print(f'\n{new}: {len(R)} paragraphs with 4 statements or more (middle {np.median(R[:, 0]):.0f}). With one or more: a point of a last syllable that differs by 3: {f(R[:, 1])} %; any syllable by 3 (RMS): {f(R[:, 2])} %; an end that goes up now and not today: {f(R[:, 3])} %; the same, and its last point 3 or more higher: {f(R[:, 4])} %. Such ends in a paragraph: {R[:, 7].mean():.1f}, {R[:, 8].mean():.1f}')
    for n in (new, old): v = [sum(u) for u in RUN[n] if len(u) >= 4]; print('  ', n, 'ends up in a paragraph: none %.0f %%, one %.0f %%, two %.0f %%, more %.0f %%' % tuple(100 * np.mean([h(k) for k in v]) for h in (lambda k: k == 0, lambda k: k == 1, lambda k: k == 2, lambda k: k > 2)), '| two that go up one after the other: %.0f %% of the paragraphs' % (100 * np.mean([any(a and b for a, b in zip(u, u[1:])) for u in RUN[n] if len(u) >= 4])))
    OUT[g] = (J, I, new, old)
if len(sys.argv) > 3:
    from tables import Table; from measures import kind; T = Table(sys.argv[3]); F = T.first; at = {(q['reader'], q['id'].rsplit('_', 1)[0], q['index']): j for j, q in enumerate(T.S)}
    for g in 'FM':
        J, I, new, old = OUT[g]; r = {}; h = {}; RU = {}
        for (n, p, x), j in at.items():
            if T.g[j] != g or kind(T.S[j]) != '.': continue
            y = lambda j: np.where(T.o[F[j]:F[j + 1]] > 0, T.y[F[j]:F[j + 1]], np.nan)
            shape(y(j), None, h.setdefault(n, [])); k = at.get((n, p, x + 1))
            if k is not None and kind(T.S[k]) == '.': r.setdefault(n, []).append(np.nanmean(y(k)[:3]) - np.nanmean(y(j)[-2:]))
        r = {n: v for n, v in r.items() if len(v) > 9}; h = {n: v for n, v in h.items() if len(v) > 9}; q = np.nanpercentile([np.nanmean(v) for v in r.values()], [5, 50, 95]); q2 = np.nanpercentile([np.nanstd(v) for v in r.values()], [5, 50, 95])
        print(f'\n{g}: join, start of the next statement less the end of this one: readers 5, 50, 95 %: {q.round(1)}; today {np.mean(J[old]):.1f}, new {np.mean(J[new]):.1f}; its SD: readers {q2.round(1)}, today {np.std(J[old]):.1f}, new {np.std(J[new]):.1f}')
        for c, t in enumerate(('spread of the syllables', 'step', 'largest step', 'movement in a syllable', 'highest of the last three less the mean')): print('   middle of statements,' if c < 4 else '   end,', t, 'readers', np.nanpercentile([np.nanmean(np.array(v)[:, c]) for v in h.values()], [5, 50, 95]).round(2), 'today %.2f, new %.2f' % tuple(np.nanmean(np.array(I[n])[:, c]) for n in (old, new)))
