"""Single clips through a speaker check, as at a door (README.md section 3).   python3 verify.py <out.json> <name>=<glob of folders> ...
Enrolled voice = mean vector of the 20 recordings of a speaker. Threshold = 99 % point of the likeness of clips of OTHER real speakers of the same sex to that voice (all pairs together)."""
import sys, glob, json, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.argv, A = [sys.argv[0]], sys.argv[1:]; sys.path.insert(0, H + '/../speakers'); import likeness as L
MEN, WOM = 'bdl rms aew ahw jmk'.split(), 'slt clb ljm lnh eey'.split(); R = {s: L.voice(L.W + 'real/' + s) for s in MEN + WOM}; N = {}
for a in A[1:]:
    n, g = a.split('='); V = [L.voice(d) for d in sorted(glob.glob(g))]; N[n] = {k: np.concatenate([v[k] for v in V]) for k in L.X}
O = {}
for k in L.X:
    C = {s: L.cen(R[s][k]) for s in R}; own = {s: np.array([v @ L.unit(R[s][k].sum(0) - v) for v in R[s][k]]) for s in R}; O[k] = {}
    for sex, S in (('men', MEN), ('women', WOM)):
        imp = np.concatenate([R[b][k] @ C[a] for a in S for b in S if a != b]); t1 = float(np.quantile(imp, .99)); t10 = float(np.quantile(imp, .9)); r = np.mean(np.concatenate([own[s] for s in S]) > t1)
        print(f'\n{k}, {sex}: threshold {t1:.3f} (10 %: {t10:.3f}); real clips of the right speaker that pass {100 * r:.0f} %; real clips of others, median {np.median(imp):.2f}'); print('%-12s' % 'pass, %', ' '.join('%5s' % s for s in S)); O[k][sex] = dict(t1=t1, right=float(r), voices={})
        for n, v in N.items(): p = [float(np.mean(v[k] @ C[s] > t1)) for s in S]; O[k][sex]['voices'][n] = dict(zip(S, p)); print('%-12s' % n, ' '.join('%5.0f' % (100 * q) for q in p), '   median', ' '.join('%5.2f' % np.median(v[k] @ C[s]) for s in S))
    al = {**{s: C[s] for s in C}}; print('nearest of the ten real voices for each clip:', {n: {s: int(c) for s, c in zip(*np.unique([max(al, key=lambda s: v[k][i] @ al[s]) for i in range(len(v[k]))], return_counts=True))} for n, v in N.items()})
json.dump(O, open(A[0], 'w'), indent=0)
