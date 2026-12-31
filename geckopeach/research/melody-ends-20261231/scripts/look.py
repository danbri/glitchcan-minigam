"""Do the readings know which statements a reader lets go up?   python3 look.py <table> <dump F> <dump M>       pairs in the right order (AUC, 50 = nothing), inside each length group"""
import json, sys, numpy as np; from tables import Table; from forms import group, GROUPS
T = Table(sys.argv[1]); F = T.first
def up(y): l = y[-2:].reshape(-1); l = l[np.isfinite(l)]; return l[-1] - l.min() if len(l) >= 4 else np.nan
def auc(x, u): a, b = x[u], x[~u]; return (np.sum(a[:, None] > b) + .5 * np.sum(a[:, None] == b)) / len(a) / len(b)
for f, g in zip(sys.argv[2:4], 'FM'):
    R = []
    for l in open(f):
        q = json.loads(l); j = int(q['id']); a, b = F[j], F[j + 1]
        if q['m'] is None or b - a != len(q['of']): continue
        v = np.array(q['vote']); p, m = np.array(q['p']), np.array(q['m']); R.append([group(b - a), up(np.where(T.o[a:b] > 0, T.y[a:b], np.nan)), (v >= 2).mean(), v.mean(), p[-1, 3] - p[-1, 0], m[-1, 3] - m[-1, 0], up(p), up(m), m[-1].mean() - m.mean(), p[-1].mean() - p.mean(), q['words'][-1][1] == '!', b - a])
    R = np.array(R, float); R = R[np.isfinite(R[:, 1])]; print(g, len(R), 'statements; mean vote', R[:, 2].mean().round(3), 'readers up', (R[:, 1] >= 2).mean().round(3))
    for n, k in (('vote', 2), ('mean rise of the readings', 3), ('last movement of p', 4), ('last movement of m', 5), ('up of m', 7), ('height of the end of m', 8), ('height of the end of p', 9)): print(f'  {n:28s}', *('%.0f' % (100 * auc(R[R[:, 0] == h, k], R[R[:, 0] == h, 1] >= 2)) for h in range(len(GROUPS))))
    print('  by group: size, readers up, mean vote, share with vote over a half', [(int((R[:, 0] == h).sum()), (R[R[:, 0] == h, 1] >= 2).mean().round(2), R[R[:, 0] == h, 2].mean().round(2), (R[R[:, 0] == h, 2] > .5).mean().round(2)) for h in range(len(GROUPS))])
