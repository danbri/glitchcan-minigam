"""The chosen form against today, paired by sentence (824 sentences, two seeds).   python3 chosen.py <old folder> <new folder> <gain> <shape> <mean>"""
import sys; ARG = sys.argv[1:]; sys.argv = sys.argv[:3]
from grid import *
g, sh, me = map(float, ARG[2:5]); new = parts(ARG[1], 'n'); a, ta = line('today', parts(ARG[0], 'k'), B=False, g=1.3, sh=.6, me=.6); b, tb = line('new', new, B=True, g=g, sh=sh, me=me); d = b - a
men = np.array([[[(p := np.sort(R[k, i]['p'][content(R['bdl', i])])[::-1])[0] - p[1:].mean(), p[0] - p[1], *[R[k, i][q] for q in ('fall', 'end', 'move', 'sd')]] for k in ('bdl', 'rms')] for i in IDS])
print('main word right: %+.1f +- %.1f points; among the two highest %+.1f +- %.1f; correlation %+.3f +- %.3f' % (100 * d[:, 0].mean(), 100 * se(d[:, 0]), 100 * d[:, 2].mean(), 100 * se(d[:, 2]), np.nanmean(d[:, 1]), se(d[:, 1])))
mm = np.nanmean(men, 0); print('bdl', mm[0].round(2), 'rms', mm[1].round(2))
for j, c in enumerate(COL): x = np.nanmean(men[:, :, j], 1); da, db = ta[:, j] - x, tb[:, j] - x; print('  %-6s new minus today %+.2f +- %.2f; distance to the men, mean: today %+.2f +- %.2f, new %+.2f +- %.2f; error in a sentence: today %.2f, new %.2f (%+.2f +- %.2f)' % (c, np.nanmean(tb[:, j] - ta[:, j]), se(tb[:, j] - ta[:, j]), np.nanmean(da), se(da), np.nanmean(db), se(db), np.nanmean(abs(da)), np.nanmean(abs(db)), np.nanmean(abs(db) - abs(da)), se(abs(db) - abs(da))))
