"""(a) Do real readers go up at the end of the same plain sentences? ARCTIC: share of the other readers that go up where one does, and where he does not. (b) The last sentence of a paragraph of three or more, test.clean.   python3 -W ignore agree.py <tab/arctic> <n-arctic.npy> <tab/test> <n-test.npy> <n2-test.npy>"""
import os, sys, numpy as np; H = os.path.dirname(os.path.abspath(__file__)) + '/../../scripts'; sys.path.insert(0, H); from tables import Table; sys.argv, a = sys.argv[:1], sys.argv[1:]
def one(y): m = np.nanmean(y, 1); l = y[-2:].reshape(-1); l = l[np.isfinite(l)]; return (l[-1] - l.min(), np.nanmean(y[-1]) - np.nanmean(m)) if len(l) >= 4 and np.isfinite(y[-1]).sum() > 1 else None
def all_(T, y): F = T.first; return [one(np.where(T.o[F[j]:F[j + 1]] > 0, y[F[j]:F[j + 1]], np.nan)) if F[j + 1] - F[j] > 3 else None for j in range(len(T.S))]
T = Table(a[0]); R, N = all_(T, T.y), all_(T, T.same(np.load(a[1]))); q = {}; [q.setdefault(s['id'], []).append((R[j], N[j])) for j, s in enumerate(T.S) if R[j] and N[j]]
yes, no, ny, nn, h, hn = [], [], [], [], [], []
for v in q.values():
    u = np.array([r[0] >= 2 for r, _ in v]); w = np.array([n[0] >= 2 for _, n in v]); e = np.array([r[1] for r, _ in v]); f = np.array([n[1] for _, n in v])
    for k in range(len(v)): o = np.delete(u, k).mean(); (yes if u[k] else no).append(o); (ny if w[k] else nn).append(o); h.append((e[k], np.delete(e, k).mean())); hn.append((f[k], np.delete(e, k).mean()))
print('ARCTIC: of the other readers go up, where a reader does %.0f %%, where he does not %.0f %%; where n does %.0f %%, where it does not %.0f %%' % tuple(100 * np.mean(x) for x in (yes, no, ny, nn)), '| height of the last syllable with the mean of the other readers: a reader r %.2f, n r %.2f' % (np.corrcoef(np.array(h).T)[0, 1], np.corrcoef(np.array(hn).T)[0, 1]))
T = Table(a[2]); Y = dict(readers=T.y, r=T.same(T.today('r')), p=T.same(T.today('p')), n=T.same(np.load(a[3])), n2=T.same(np.load(a[4])))
for t, f in (('last of a paragraph', lambda s: s['index'] == s['count'] - 1), ('not the last', lambda s: s['index'] < s['count'] - 1)):
    J = [j for j, s in enumerate(T.S) if s['count'] >= 3 and f(s) and s['ends'][-1] == '.']
    for n, y in Y.items(): v = all_(T, y); v = np.array([v[j] for j in J if v[j]]); print(t, n, len(v), 'up by 2: %.1f %% (%.1f); ends over the mean %.1f %% (%.1f); last syllable %.1f' % (100 * (v[:, 0] >= 2).mean(), 100 * (v[:, 0] >= 2).std() / len(v) ** .5, 100 * (v[:, 1] > 0).mean(), 100 * (v[:, 1] > 0).std() / len(v) ** .5, v[:, 1].mean()))
