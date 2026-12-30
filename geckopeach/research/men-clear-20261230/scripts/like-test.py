"""Likeness of our men to many readers, and of the men to each other (three recognisers).   python3 like-test.py <out.json> <folder of readers>,... <our folder> <pattern> <forms ...>
Vector of a person: mean of up to 12 sentences. usual: the highest likeness of each reader to all other readers."""
import glob, json, os, sys, numpy as np; from multiprocessing import Pool
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/speakers'); from likeness import vec, cen, X
def job(a): n, F = a; Q = [vec(f) for f in F]; return n, {k: cen(np.array([q[k] for q in Q])) for k in X}
if __name__ == '__main__':
    out, rd, our, pat, *N = sys.argv[1:]; J = []
    for r in rd.split(','):
        for d in sorted(glob.glob(r + '/*/')): F = sorted(f for f in glob.glob(d + '*') if f.endswith(('wav', 'flac'))); J.append((os.path.basename(d[:-1]), F[::max(1, len(F) // 12)][:12]))
    R = [n for n, _ in J]; J += [(n, sorted(glob.glob(f'{our}/{n}/{pat}'))[:12]) for n in N]
    with Pool(2) as p: V = dict(p.imap_unordered(job, J))
    O = {'readers': len(R)}
    for k in X:
        M = np.array([[V[a][k] @ V[b][k] if a != b else -1 for b in R] for a in R]); O['usual ' + k] = np.quantile(M.max(1), [.05, .5, .95]).round(2).tolist(); print(k, 'readers, nearest other: 5, 50, 95 %', O['usual ' + k])
        for n in N: l = sorted(((round(float(V[n][k] @ V[r][k]), 2), r) for r in R), reverse=True)[:3]; O[f'{n} {k}'] = l; print('  %-18s' % n, l)
        O['men ' + k] = {f'{a} {b}': round(float(V[a][k] @ V[b][k]), 2) for i, a in enumerate(N) for b in N[i + 1:]}
        for a, b in (('presentclear', 'lowerclear'), ('presentclear', 'higherclear'), ('lowerclear', 'higherclear'), ('presentreal2', 'lower'), ('presentreal2', 'higher'), ('presentreal2', 'presentclear'), ('lower', 'lowerclear'), ('higher', 'higherclear')): print('  %s, %s: %.2f' % (a, b, V[a][k] @ V[b][k]))
    json.dump(O, open(out, 'w'), indent=0)
