"""Ends of the statements of the new readers in the engine (test B), own code: share by length, other limits, distribution, like a question, "said ...", place in the paragraph.
  python3 share.py <table> <points F> <points M> [<sound F and M: json of sound.py> <folder of readers.py>]"""
import glob, json, pickle, re, sys, numpy as np; from tables import Table
T = Table(sys.argv[1]); F = T.first; SAID = set('said replied answered asked cried explained returned exclaimed whispered suggested murmured remarked observed added declared shouted muttered continued repeated demanded thought'.split())
def rise(y): l = np.asarray(y, float)[-2:].ravel(); l = l[np.isfinite(l)]; return l[-1] - l.min() if len(l) > 3 else np.nan
f = lambda v: '%.0f (%.1f)' % (100 * np.mean(v), 100 * np.std(v) / max(1, len(v)) ** .5)
for file, who, g in zip(sys.argv[2:4], ('woman', 'man'), 'FM'):
    P = json.load(open(file)); R = []
    for i, x in P[who + 'ends'].items():
        j = int(i); a, b = F[j], F[j + 1]; q = T.S[j]; o = P[who + 'ask2'][i]
        if len(x) != 1 or len(x[0]['y']) < 2: continue
        r = np.where(T.o[a:b] > 0, T.y[a:b], np.nan); y, y0 = np.array(x[0]['y']), np.array(o[0]['y'])
        if not np.isfinite(rise(r)): continue
        R.append([b - a, any(w.lower() in SAID for w in q['words'][-8:]), q['reader']] + [v for z in (r, y0, y) for v in (rise(z), np.nanmean(z[-1]) - np.nanmean(np.nanmean(z, 1)), z[-1][np.isfinite(z[-1])][-1] - z[-1][np.isfinite(z[-1])][0] if np.isfinite(z[-1]).any() else np.nan)] + [((y - y0) ** 2).mean() ** .5, ((y - y0) ** 2).mean(1).max() ** .5])
    N = np.array([r[0] for r in R]); S = np.array([r[1] for r in R]); W = np.array([r[2] for r in R]); V = np.array([r[3:] for r in R], float); A = V[:, [0, 3, 6]]
    print(f'\n{who}: {len(R)} statements of {len(set(W))} readers; up by 2 or more: readers, today, new, new less readers')
    for lo, hi in ((2, 4), (5, 8), (9, 15), (16, 30), (31, 999), (2, 999)):
        k = (N >= lo) & (N <= hi); u = A[k] >= 2; d = u[:, 2].astype(float) - u[:, 0]; print(f'  {lo} to {hi} syllables ({k.sum()}): {f(u[:, 0])} | {f(u[:, 1])} | {f(u[:, 2])} | {100 * d.mean():+.1f} ({100 * d.std() / len(d) ** .5:.1f})')
    e = np.array([[np.mean(A[W == w][:, c] >= 2) for c in (0, 2)] for w in set(W) if (W == w).sum() >= 20]); print('  reader by reader: up, 5, 25, 50, 75, 95 %:', (100 * np.percentile(e[:, 0], [5, 25, 50, 75, 95])).round(0), ' the new form on their texts: middle', round(100 * np.median(e[:, 1])), '; mean over readers, SE: readers %.1f (%.1f), new %.1f (%.1f)' % (100 * e[:, 0].mean(), 100 * e[:, 0].std() / len(e) ** .5, 100 * e[:, 1].mean(), 100 * e[:, 1].std() / len(e) ** .5))
    for l in (1, 1.5, 2, 3, 4, 6): print(f'  over {l}:', *(f(A[:, c] >= l) for c in range(3)))
    print('  rise 1.7 to 1.95:', *(f((A[:, c] > 1.7) & (A[:, c] < 1.95)) for c in range(3)))
    for t, k in (('said', S), ('others', ~S)): print(f'  {t} ({k.sum()}): up by 2', *(f(A[k][:, c] >= 2) for c in range(3)), '| up by 4', *(f(A[k][:, c] >= 4) for c in range(3)), '| up by 6', *(f(A[k][:, c] >= 6) for c in range(3)))
    print('  last syllable over the mean:', *(f(V[:, c] > 0) for c in (1, 4, 7)), '| up by 4 and over the mean (like a question):', *(f((V[:, c] >= 4) & (V[:, c + 1] > 0)) for c in (0, 3, 6)), '| last syllable less the mean, 10, 50, 90 %:', *(np.nanpercentile(V[:, c], [10, 50, 90]).round(1) for c in (1, 4, 7)))
    print('  less than today: RMS %.2f, largest syllable %.1f, both limits of rule 10 %.0f %%' % (np.median(V[:, 9]), np.median(V[:, 10]), 100 * np.mean((V[:, 9] >= 1.5) & (V[:, 10] >= 3))))
