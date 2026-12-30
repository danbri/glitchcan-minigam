"""Likeness of the voices to the readers of the goal and to the ten readers of ARCTIC: three speaker recognisers, cosine of the means, and its 5 to 95 % range over 200 random choices of the texts of both.
  python3 like.py <out.json> <folder with one folder of flac for each reader> <temporary folder> <name>=<folder of wav> ...
Also: how near two readers of the same sex are to each other (middle, highest)."""
import glob, itertools, json, os, sys, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/speakers'); from likeness import voice, vec, cen, X, W
if __name__ == '__main__':
    out, d, tmp, *N = sys.argv[1:]; os.makedirs(tmp, exist_ok=True); SEX = {s: v['sex'] for f in ('halves', 'halvesC') for s, v in json.load(open(f'{H}/../data/{f}.json')).items()}; V = {}; rng = np.random.default_rng(3)
    for s in SEX:
        c = f'{tmp}/{s}.npz'
        if not os.path.exists(c):
            Q = []
            for f in [f for f in sorted(glob.glob(f'{d}/{s}/*.flac')) if 'mic1' not in f][:12]: x, fs = sf.read(f); sf.write(tmp + '/a.wav', x, fs); Q.append(vec(tmp + '/a.wav'))
            np.savez(c, **{k: np.array([q[k] for q in Q]) for k in X})
        V[s] = dict(np.load(c))
    A = {s: voice(W + 'real/' + s) for s in 'aew ahw bdl jmk rms clb eey ljm lnh slt'.split()}; J = dict(readers={}, ours={}); pick = lambda v, k: v[k][rng.integers(0, len(v[k]), len(v[k]))]
    for g in 'FM':
        L = [s for s in SEX if SEX[s] == g]; q = {k: [float(cen(V[a][k]) @ cen(V[b][k])) for a, b in itertools.combinations(L, 2)] for k in X}; J['readers'][g] = {k: dict(n=len(L), middle=round(float(np.median(v)), 2), p95=round(float(np.quantile(v, .95)), 2), highest=round(max(v), 2)) for k, v in q.items()}; print(g, J['readers'][g])
    for a in N:
        n, f = a.split('='); v = voice(f); J['ours'][n] = {}
        for name, G in (('arctic', A), ('goal', V)):
            for k in X:
                l = {s: float(cen(v[k]) @ cen(G[s][k])) for s in G}; b = max(l, key=l.get); r = [float(cen(pick(v, k)) @ cen(pick(G[b], k))) for _ in range(200)]; o = J['ours'][n][f'{name} {k}'] = dict(highest=round(l[b], 2), reader=b, range=[round(float(z), 2) for z in np.quantile(r, [.05, .95])], next=[round(z, 2) for z in sorted(l.values())[-4:-1]]); print(n, name, k, o, flush=True)
    json.dump(J, open(out, 'w'), indent=1)
