"""Tables from score.py: means, paired differences between neighbouring steps, Frechet and kernel distances to the readers, standard errors by leaving out one sentence at a time.
  python3 table.py <ref.npz> <scores.pkl> [...] -- <out.json> <set, set, ... in the order of the steps> [-- more groups]
A name may stand in several groups."""
import json, pickle, sys, numpy as np
A = sys.argv[1:]; i = A.index('--'); Z = np.load(A[0]); O = {}; [O.setdefault(k, {}).update(v) for f in A[1:i] for k, v in pickle.load(open(f, 'rb')).items()]; out = A[i + 1]; G = [[]]
for a in A[i + 2:]: G.append([]) if a == '--' else G[-1].append(a)
E = ('wavlm6', 'wavlm9', 'hubert6'); ONE = ['utmos', 'nisqa', 'p808', *[e + 'near' for e in E], 'mod1', 'mod4', 'mod10', 'mod25', 'shape', 'move', 'fine', 'period', 'strength', 'depth_low', 'depth_mid', 'depth_high', 'depth_top', 'hz', 'pitch']; R = {e: (Z[e + 'b'].mean(0), np.cov(Z[e + 'b'].T), Z[e + 'mm']) for e in E}
def root(C): w, V = np.linalg.eigh(C); return (V * np.sqrt(np.maximum(w, 0))) @ V.T
RT = {e: root(R[e][1]) for e in E}
def frechet(e, n, s, S):
    m = s / n; C = S / n - np.outer(m, m); q = RT[e]; w = np.linalg.eigvalsh(q @ C @ q); return float(((m - R[e][0]) ** 2).sum() + np.trace(C) + np.trace(R[e][1]) - 2 * np.sqrt(np.maximum(w, 0)).sum())
kern = lambda a, b: (a @ b.T / a.shape[1] + 1) ** 3
RR = {}
for e in E: K = kern(R[e][2], R[e][2]); n = len(K); RR[e] = (K.sum() - np.trace(K)) / n / (n - 1)
def series(v, ids):
    """for each measure: value, values without one sentence each"""
    o = {k: (lambda x: (np.nanmean(x), (np.nansum(x) - np.nan_to_num(x)) / np.maximum(1, np.isfinite(x).sum() - np.isfinite(x))))(np.array([v[i][k] for i in ids])) for k in ONE}
    for e in E:
        n, s, S = (np.array([v[i][e + k] for i in ids], float) for k in 'nsS'); T = n.sum(), s.sum(0), S.sum(0); o['frechet_' + e] = frechet(e, *T), np.array([frechet(e, T[0] - n[j], T[1] - s[j], T[2] - S[j]) for j in range(len(ids))])
        m = np.array([v[i][e + 'm'] for i in ids], float); K = kern(m, m); d = np.diag(K); c = kern(m, R[e][2]).mean(1); N = len(m); q = K.sum() - d.sum(); f = lambda q, c, N: q / N / (N - 1) - 2 * c / N + RR[e]; o['kernel_' + e] = f(q, c.sum(), N), np.array([f(q - 2 * (K[j].sum() - d[j]), c.sum() - c[j], N - 1) for j in range(N)])
    return o
se = lambda q: float(np.sqrt((len(q) - 1) * np.var(q))); J = {}
for g in G:
    g = [n for n in g if n in O]
    if not g: continue
    ids = sorted(set.intersection(*[set(O[n]) for n in g])); X = {n: series(O[n], ids) for n in g}; t = J['  '.join(g[:1]) + ' ' + str(len(ids)) + ' files'] = {}
    for k in X[g[0]]: t[k] = {n: dict(value=round(float(X[n][k][0]), 4), se=round(se(X[n][k][1]), 4), **({} if n == g[0] else dict(step=round(float(X[n][k][0] - X[p][k][0]), 4), step_se=round(se(X[n][k][1] - X[p][k][1]), 4), all=round(float(X[n][k][0] - X[g[0]][k][0]), 4), all_se=round(se(X[n][k][1] - X[g[0]][k][1]), 4)))) for p, n in zip([None, *g], g)}
    print('\n%d files' % len(ids)); print('%-16s' % '' + ''.join('%19s' % n[-18:] for n in g))
    for k, v in t.items(): print('%-16s' % k + ''.join(('%8.3f' % q['value']) + ('           ' if 'all' not in q else '%+6.2f(%+4.1f)' % (q['step'], q['step'] / max(q['step_se'], 1e-9))) for q in v.values()))
json.dump(J, open(out, 'w'), indent=0)
