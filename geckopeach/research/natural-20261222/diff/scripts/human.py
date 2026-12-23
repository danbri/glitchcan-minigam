"""How far is another real man from the target, on the same measure? The same sentences of other CMU ARCTIC speakers, aligned to the target
by dynamic time warping on the normed log-mel frames (free path, steps 1-1, 1-2, 2-1). The same warping is given to every system, so all have the same help.
  python3 human.py <ref dir> <fit dir> <data dir with <spk>.parquet> <out.json> conds spk,spk"""
import glob, io, json, sys
import numpy as np, soundfile as sf, pyarrow.parquet as pq
import measure as M
ref, fit, data, out, conds, spk = sys.argv[1:7]
R = json.load(open(ref + '/ref.json')); key = lambda s: ''.join(ch for ch in s.lower() if ch.isalnum())
def prep(x):
    X = M.lm(x); return np.maximum(X, X.max() - 60)
def dtw(X, Y):
    C = np.sqrt(((X[:, None] - Y[None]) ** 2).mean(2)); n, m = C.shape; Q = np.full((n, m), 1e9); B = np.zeros((n, m), int); Q[0, :20] = C[0, :20]
    for i in range(1, n):
        c = np.stack([np.r_[1e9, Q[i - 1, :-1]], np.r_[1e9, 1e9, Q[i - 1, :-2]], Q[i - 1] + 1.]); B[i] = c.argmin(0); Q[i] = c.min(0) + C[i]
    j = int(Q[-1, -20:].argmin()) + m - 20; p = [j]
    for i in range(n - 1, 0, -1): j -= [1, 2, 0][B[i, j]]; p.append(j)
    return np.array(p[::-1])
S = {}
for s in spk.split(','):
    t = pq.read_table(f'{data}/{s}.parquet').to_pydict(); tc = [k for k in t if isinstance(t[k][0], str)]
    idx = {key(t['text'][i]): i for i in range(len(t['text']))}
    S[s] = {r['id']: t['audio'][idx[key(r['text'])]]['bytes'] for r in R if key(r['text']) in idx}
res = {}
for c in spk.split(',') + conds.split(','):
    v = []
    for r in R:
        x, _ = sf.read(f'{ref}/{r["id"]}.wav'); X = prep(x)
        try: y, fs = sf.read(io.BytesIO(S[c][r['id']]) if c in S else f'{fit}/{c}/{r["id"]}.wav')
        except Exception: continue
        if c in S:  # cut the silence at the ends
            assert fs == 16000
        Y = prep(y); cls = np.array([''] * len(X), object)
        for p in r['phones']: cls[int(np.ceil(p['t0'] * 100)):int(np.ceil(p['t1'] * 100))] = M.OF.get(p['p'], 'sil')
        sp = (cls != 'sil') & (cls != ''); vo = cls == 'vowel'
        Y = Y - np.median(Y) + np.median(X)
        for _ in range(3):
            q = dtw(X, Y); Z = Y[q]; Y = Y + (X[sp] - Z[sp]).mean(0)     # best fixed equaliser: speaker and microphone mean removed
        d = np.sqrt(((Y[q] - X) ** 2).mean(1)); v.append([d[sp].mean(), d[vo].mean()])
    v = np.array(v); res[c] = dict(n=len(v), all=v[:, 0].tolist(), vowel=v[:, 1].tolist())
    print(f'{c:8s} n={len(v)} warped + best EQ: speech {v[:,0].mean():.2f} +- {v[:,0].std(ddof=1)/len(v)**.5:.2f}, vowels {v[:,1].mean():.2f} +- {v[:,1].std(ddof=1)/len(v)**.5:.2f}', flush=True)
json.dump(res, open(out, 'w'), indent=0)
