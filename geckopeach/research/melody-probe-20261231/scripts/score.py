"""Shares of the readers' height (inside the sentence) and movement that are explained; readers as groups.
  python3 score.py <arm,arm,...> [ref]      an arm: r, p, h, m, b (= r+p+h), or a mix with +, e.g. p+a, r+p+h+m+S-s; names of fit.py are the mean of all their seeds, or one seed: a-0; * = the first arm of the list b+
The mix (one number for each part and sex) comes from dev. Then for all arms the ratio to `ref` with SE (readers drawn again 1000 times). SETS=test,new,nr"""
import glob, sys; from common import *
SETS = os.environ.get('SETS', 'test,new,nr').split(',')
class Scores:
    def __init__(s, sets=SETS): s.D = {n: Part(n) for n in ['dev', *sets]}; s.sets = sets; s.c = {}
    def raw(s, name, n):
        """height inside the sentence, movement, height"""
        if (name, n) not in s.c:
            D = s.D[n]
            if name in D.base: v = np.stack(D.hv(D.base[name]), 1)
            else:
                f = [f'{P}/{name}.npz'] if os.path.exists(f'{P}/{name}.npz') else sorted(glob.glob(f'{P}/{name}-[0-9].npz')); assert f, name; v = np.mean([np.load(q)[n][:, :3] for q in f], 0)
            v = np.array(v, np.float64); v[:, 0] = inside(v[:, 0], D.i, D.oh); s.c[name, n] = v
        return s.c[name, n]
    def mix(s, arm):
        """arm -> {set: (height, movement)}, numbers of the mix from dev"""
        N = arm.replace('b', 'r+p+h').split('+'); D = s.D['dev']; R = {n: np.zeros((len(s.D[n].h), 2)) for n in s.D}
        for j, (y, o) in enumerate(((D.hc, D.oh), (D.v, D.ov))):
            for g in 'FM':
                k = o & (D.sex == g); A = np.c_[tuple(s.raw(n, 'dev')[k, j] for n in N) + (np.ones(k.sum()),)]; c = np.linalg.solve(A.T @ A + 1e-3 * np.eye(len(N) + 1), A.T @ y[k])
                for n, Q in s.D.items(): z = Q.sex == g; R[n][z, j] = np.c_[tuple(s.raw(m, n)[z, j] for m in N) + (np.ones(z.sum()),)] @ c
                if os.environ.get('SHOW'): print(arm, 'hv'[j], g, c.round(2))
        return R
    def sums(s, R, sets=None, pick=None):
        """for each reader: squared error, squares, of height and movement (4 numbers)"""
        O = []
        for n in sets or s.sets:
            D = s.D[n]; ids = np.unique(D.reader, return_inverse=True); f = lambda v, o: np.bincount(ids[1], v * o, len(ids[0])); W = []
            for j, (y, o) in enumerate(((D.hc, D.oh), (D.v, D.ov))): o = o if pick is None else o & pick[n]; m = 0 if j == 0 else y[D.ov].mean(); W += [f((y - R[n][:, j]) ** 2, o), f((y - m) ** 2, o)]
            O.append(np.stack(W, 1))
        return np.concatenate(O)
def share(M): t = M.sum(-2); h, v = 1 - t[..., 0] / t[..., 1], 1 - t[..., 2] / t[..., 3]; return np.stack([h, v, (h + v) / 2], -1)
def boot(L, n=1000): i = np.random.default_rng(0).integers(0, len(L[0]), (n, len(L[0]))); return [share(M[i]) for M in L]
def rr(s, R, n, j): D = s.D[n]; y, o = ((D.hc, D.oh), (D.v, D.ov))[j]; return np.corrcoef(y[o], R[n][o, j])[0, 1]
if __name__ == '__main__':
    A = sys.argv[1].split(','); ref = sys.argv[2] if len(sys.argv) > 2 else A[0]; s = Scores(); X = {a: s.mix(a) for a in dict.fromkeys(A + [ref])}; M = {a: s.sums(X[a]) for a in X}; B = dict(zip(M, boot(list(M.values())))); print('readers', len(M[ref]), '| arm | dev E | height | movement | E | E / E of', ref, '| difference in E | r height, movement |')
    for a in A: v = share(M[a]); d = share(s.sums(X[a], ['dev']))[2]; q = B[a][:, 2] / B[ref][:, 2]; e = B[a][:, 2] - B[ref][:, 2]; print(f'| `{a}` | {d:.4f} | {v[0]:.3f} ({B[a][:, 0].std():.3f}) | {v[1]:.3f} ({B[a][:, 1].std():.3f}) | {v[2]:.4f} | {v[2] / share(M[ref])[2]:.3f} ({q.std():.3f}) | {v[2] - share(M[ref])[2]:+.4f} ({e.std():.4f}) | {np.mean([rr(s, X[a], n, 0) for n in s.sets]):.2f}, {np.mean([rr(s, X[a], n, 1) for n in s.sets]):.2f} |')
