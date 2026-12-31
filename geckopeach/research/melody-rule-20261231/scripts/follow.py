"""EXPLORATION after the last test (dev.clean and ARCTIC only): a repair that follows the size of the slide in p itself: at each of the twelve positions a + b times p's own value there.
  python3 follow.py <dev prefix> <arctic prefix> <out folder>      -> <out>/dev-f.npy, arctic-f.npy"""
import sys; from arms import *
def more(T, p, names, X):
    """X times the value of p at this place: for levels the mean of the syllable less that of the sentence, for movements the movement of p"""
    lev = p.mean(1); s = np.zeros(len(lev)); F = T.first
    for a, b in zip(F[:-1], F[1:]): s[a:b] = lev[a:b] - lev[a:b].mean()
    mv = (p - p.mean(1, keepdims=True)) @ SLOPE / (SLOPE ** 2).sum(); return np.concatenate([X, np.stack([X[:, :, k] * (mv if 'movement' in n else s)[:, None] for k, n in enumerate(names)], -1), np.repeat(s[:, None, None], 4, 1)], -1).astype(np.float32)
if __name__ == '__main__':
    T, names, X, use = table_of(sys.argv[1]); p = T.same(T.today('p')); Z = more(T, p, names, X); C = {}; g = T.g[T.i]
    for q in 'FM':
        W = sorted(n for n in T.who if T.sex[n] == q); e = []
        for V in (X, Z): e.append(np.mean([explained(V, T.y - p, weights(T, use, W[h::4]), *fit(V, T.y - p, weights(T, use, [n for i, n in enumerate(W) if i % 4 != h]), 1e-3)) for h in range(4)]))
        C[q] = fit(Z, T.y - p, weights(T, use, W), 1e-3)[0]; k = len(names); print(q, 'explained part, fixed %.4f, following %.4f' % tuple(e)); print('   ' + '; '.join(f'{n} {C[q][i]:+.1f} {C[q][i + k]:+.2f}' for i, n in enumerate(names)) + '; all %+.2f' % C[q][-1])
    z, F = corrected(T, p, Z, use, C, 1); np.save(sys.argv[3] + '/dev-f.npy', z.astype(np.float64)); print(F)
    A, _, XA, ua = table_of(sys.argv[2]); pa = A.same(A.today('p')); ga = A.g[A.i]; out = pa.copy(); ZA = more(A, pa, names, XA)
    for q in 'FM': k = ua & (ga == q); f, d = F[q]; u = pa[k] + ZA[k] @ C[q]; m = pa[k].mean(); out[k] = m + f * (u - m - d) # the numbers of dev.clean, no new fit
    np.save(sys.argv[3] + '/arctic-f.npy', out.astype(np.float64))
