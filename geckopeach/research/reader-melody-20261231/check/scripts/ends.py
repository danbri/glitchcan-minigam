"""Single sentences, not means: how the engine ends its statements, and its highest and strangest syllables, against the readers on the same sentences.   python3 ends.py <table prefix> <points.json of points.mjs on the texts of this table>
Readers: their four points for each syllable, only where a pitch was measured, width of the middle reader of the sex; ours: round the median of the person over all sentences, as wide as the engine makes them (SD is printed).
up: last point less the lowest of the last eight (two syllables); rise: last less first point in the last syllable; standard error over the sentences"""
import json, os, sys, numpy as np; H = os.path.dirname(os.path.abspath(__file__)) + '/../../scripts'; sys.path.insert(0, H); from tables import Table
T = Table(sys.argv[1]); F = T.first; P = json.load(open(sys.argv[2])); at = {}; [at.setdefault(q['id'], []).append(j) for j, q in enumerate(T.S)]; WHO = dict(manboth='M', mantune='M', womanclear='F', womantune='F')
def one(y):
    m = np.nanmean(y, 1); v = y.reshape(-1); v = v[np.isfinite(v)]; l = y[-2:].reshape(-1); l = l[np.isfinite(l)]; e = y[-1][np.isfinite(y[-1])]
    if len(l) < 4 or len(e) < 2 or np.isfinite(m).sum() < 4: return None
    mm = np.nanmean(m); s = np.abs(np.diff(m)); return [l[-1] - l.min(), e[-1] - e[0], np.nanmean(y[-1]) - mm, np.nanmax(m), np.nanmin(m), np.nanmax(s), l[-1] - np.median(v)]
def show(n, R, lim):
    R = np.array(R); f = lambda b: '%5.1f (%.1f)' % (100 * b.mean(), 100 * b.std() / len(b) ** .5); print(f'{n:22s}{len(R):5d} | up by 2 {f(R[:, 0] >= 2)} | up by 4 {f(R[:, 0] >= 4)} | last syllable rises over 1 {f(R[:, 1] > 1)} | ends over the mean {f(R[:, 2] > 0)} | up by 2 AND over the mean {f((R[:, 0] >= 2) & (R[:, 2] > 0))} | highest over the 99.5 % of readers {f(R[:, 3] > lim[0])} | step over their 99.5 % {f(R[:, 5] > lim[1])}')
for g in 'MF':
    ids = [i for i in P['manboth'] if all(i in P[p] and len(P[p][i]) == 1 for p in P)]; X = {}
    for i in ids:
        for j in at[i.split('|')[0]]:
            if T.g[j] == g: y = np.where(T.o[F[j]:F[j + 1]] > 0, T.y[F[j]:F[j + 1]], np.nan); r = one(y) if len(y) > 3 else None; r and X.__setitem__(i, r)
    A = np.array(list(X.values())); lim = np.quantile(A[:, 3], .995), np.quantile(A[:, 5], .995); print("\nwomen" if g == "F" else "\nmen", 'highest syllable of a sentence, 99.5 %% of the sentences of readers: %.1f semitones; largest step %.1f' % lim)
    ours = {}
    for p in [p for p in P if WHO[p] == g]: L = {i: np.array(P[p][i][0]['y']) for i in ids}; m = np.median(np.concatenate([v.reshape(-1) for v in L.values()])); print(p, 'middle %.1f, SD %.2f' % (m, np.std(np.concatenate([v.reshape(-1) for v in L.values()]))), '; readers SD %.2f' % T.width[g]); ours[p] = {i: v - m for i, v in L.items()}
    for k in ('.', 'yn', 'say', 'wh', 'or'):
        J = [i for i in X if i.endswith('|' + k)]
        if len(J) < 5: continue
        print(k); show('readers', [X[i] for i in J], lim)
        for p, L in ours.items(): R = [one(L[i]) for i in J]; show(p, [r for r in R if r], lim)
        if k == '.':
            for p, L in ours.items():
                if 'tune' in p: q = sorted(((one(L[i])[0], one(L[i])[2], i) for i in J if one(L[i])), reverse=True); print('   strongest rises:', [(round(a, 1), round(b, 1), i) for a, b, i in q if b > 0][:4])
