"""Likeness to many readers, and what "the same person" gives.  python3 like.py <out.json> <temporary folder> <folder of readers>[,<folder>...] <who.json>[,...] <our folder> <forms ...>
Vector of a person: mean of up to 12 sentences. The same person: two sets of 6 sentences each. A random person: highest value of each reader to all others of the same sex."""
import glob, json, os, sys, numpy as np, soundfile as sf
from multiprocessing import Pool; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../natural-20261222/speakers'); from likeness import vec, cen, voice, X, W
def job(a):
    n, L, tmp = a; c = f'{tmp}/{n}.npz'
    if not os.path.exists(c):
        Q = []
        for f in L: x, fs = sf.read(f); t = f'{tmp}/{os.getpid()}.wav'; sf.write(t, x, fs); Q.append(vec(t))
        np.savez(c, **{k: np.array([q[k] for q in Q]) for k in X})
    return n, dict(np.load(c))
if __name__ == '__main__':
    out, tmp, rds, whos, our, *N = sys.argv[1:]; os.makedirs(tmp, exist_ok=True); S = {}; J = []
    for r, w in zip(rds.split(','), whos.split(',')):
        for s, v in json.load(open(w)).items(): S[s] = v['sex']; F = sorted(f for f in glob.glob(f'{r}/{s}/*.*') if f.endswith(('wav', 'flac'))); J.append((s, F[::max(1, len(F) // 12)][:12], tmp))
    for n in N: J += [(n + '-q', sorted(glob.glob(f'{our}/{n}/q*.wav')), tmp), (n + '-r', sorted(glob.glob(f'{our}/{n}/s*.wav')), tmp)]
    with Pool(int(os.environ.get("JOBS", 3))) as p: V = dict(p.map(job, J, chunksize=1))
    A = {s: voice(W + 'real/' + s) for s in os.listdir(W + 'real')}; R = {}
    for g in 'FM':
        L = [s for s in S if S[s] == g]
        for k in X: M = np.array([[float(cen(V[a][k]) @ cen(V[b][k])) if a != b else -1 for b in L] for a in L]); same = [float(cen(V[a][k][::2]) @ cen(V[a][k][1::2])) for a in L]; R[f'{g} {k}'] = dict(n=len(L), nearest=np.quantile(M.max(1), [.05, .5, .95]).round(2).tolist(), same=np.quantile(same, [0, .05, .5]).round(2).tolist(), over35=int((M.max(1) > .35).sum())); print(g, k, R[f'{g} {k}'])
    for n in N:
        for q in ('q', 'r'):
            for k in X:
                v = V[f'{n}-{q}'][k]; l = sorted(((round(float(cen(v) @ cen(V[s][k])), 2), s) for s in S), reverse=True); a = max((round(float(cen(v) @ cen(A[s][k])), 2), s) for s in A); R[f'{n} {q} {k}'] = dict(top=l[:4], arctic=a, over35=sum(x[0] > .35 for x in l), self_=round(float(cen(v[::2]) @ cen(v[1::2])), 2)); print(n, q, k, R[f'{n} {q} {k}'])
    json.dump(R, open(out, 'w'))
