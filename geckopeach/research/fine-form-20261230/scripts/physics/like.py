"""Likeness of our persons to many readers (three recognisers).   python3 like.py <out.json> <folder with one folder for each reader> <our folder> <forms ...>
Each voice: mean of up to 12 sentences. Prints the likeness of each reader to the nearest other reader (5, 50, 95 %), and of each form to its nearest reader, and of each second form to the form before it."""
import glob, json, os, sys, numpy as np; from multiprocessing import Pool
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../natural-20261222/speakers'); from likeness import vec, cen, X
def job(a): n, F = a; Q = [vec(f) for f in F]; return n, {k: cen(np.array([q[k] for q in Q])) for k in X}
if __name__ == '__main__':
    out, rd, our, *N = sys.argv[1:]; R = sorted(os.listdir(rd)); J = [(r, sorted(glob.glob(f'{rd}/{r}/*'))[:12]) for r in R] + [(n, sorted(glob.glob(f'{our}/{n}/*.wav'))[:12]) for n in N]
    with Pool(1) as p: V = dict(p.imap_unordered(job, J))
    O = {}
    for k in X:
        M = np.array([[V[a][k] @ V[b][k] if a != b else -1 for b in R] for a in R]); O['readers ' + k] = np.quantile(M.max(1), [.05, .5, .95]).round(2).tolist(); print(k, 'readers, nearest other: 5, 50, 95 %', O['readers ' + k])
        for i, n in enumerate(N): l = max(float(V[n][k] @ V[r][k]) for r in R); s = float(V[n][k] @ V[N[i - 1]][k]) if i % 2 else 1; O[f'{n} {k}'] = [round(l, 2), round(s, 2)]; print('  %-12s nearest reader %.2f%s' % (n, l, '; to the form before it %.2f' % s if i % 2 else ''))
    json.dump(O, open(out, 'w'), indent=0)
