"""The places of the loss of ../groups.md with a correction for all tests together (../check.md, test G).   python3 holm.py <scores.json>
Test: gain of the group less the gain of the same time by lot (bands: less the mean of the other two), t test over sentences, one side. Both directions: the larger p of the two. Holm over all voices, models and groups."""
import sys; f = sys.argv[1]; sys.argv = ['table.py', f]; exec(open(__file__.rsplit('/', 1)[0] + '/table.py').read()); from scipy.stats import t as T_
tst = lambda v: float(T_.sf(v.mean() / (v.std(ddof=1) / len(v) ** .5), len(v) - 1)); rows = []
for w in R:
    for m, l in K:
        for g in G + ['low', 'mid', 'high']:
            a, b = over(w, 'A', g, m), over(w, 'B', g, m); L = loss(w, m).mean(); rows.append((max(tst(a), tst(b)), w, l, g, 100 * a.mean() / L, 100 * b.mean() / L, tst(a), tst(b), 100 * share(w, g)))
rows.sort(); n = len(rows); hold = True; print(n, 'places tested; p both directions, over the time by lot A and B in % of the loss, part of the time')
for k, r in enumerate(rows[:14]):
    hold &= r[0] * (n - k) < .05; print('%-6s %-8s %-8s p %.5f, corrected %.3f %s| A %+.0f %% (p %.4f), B %+.0f %% (p %.4f), time %.0f %%' % (*r[1:4], r[0], min(1, r[0] * (n - k)), 'HOLDS ' if hold else '', r[4], r[6], r[5], r[7], r[8]))
