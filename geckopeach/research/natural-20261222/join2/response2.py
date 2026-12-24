"""How far a network with releases follows its level input, at the recorded times and pitch (vary/response.py and calib.py for r3net networks; Python engine).
  python3 response2.py <ema.pkl> V|train [factors ...]     default factors 0 1; train = 60 training sentences (the choice of vary/calib.py). Never use V for the factor."""
import sys, os, json, pickle, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; sys.argv = [sys.argv[0], '/home/user/wt-diff-dl/vary']; sys.path[:0] = [H + '/../r3net', H + '/../vary']
import render3 as R, levdata as LD, data as DT, direct as D
S = '/home/user/wt-diff-dl/'; m = json.load(open(H + '/../vary/data/levmean.json')); L = pickle.load(open(S + 'join2/lev.pkl', 'rb')); q = pickle.load(open(A[0], 'rb')); X = pickle.load(open(S + 'r3net/data-rel2.pkl', 'rb')); go = R.renderer(q); K = [float(v) for v in A[2:]] or [0., 1.]
I = [i for i in L if LD.M[i]['split'] == 'V']
if A[1] == 'train': I = sorted(i for i in L if LD.M[i]['split'] == 'train' and X[i]['dur'] < 3.55); I = [I[k] for k in np.sort(np.random.default_rng(8).permutation(len(I))[:60])]
c = lambda v: v - v.mean(); E = {f: [] for f in K}; T, U = [], []
for i in I:
    k, x = LD.levels(i, m); t = LD.M[i]['t'][k]; T.append(c(LD.M[i]['lev'][k])); U.append(c(4 * x))
    for f in K: y, _ = go({**X[i], 'flt': np.c_[X[i]['flt'], f * L[i]].astype(np.float32)}); w = D.prep(y.astype(float), 16000); E[f].append(c(np.array([DT.colour(w, a, b)[0] for a, b in t])))
T, U = np.concatenate(T), np.concatenate(U); E = {f: np.concatenate(v) for f, v in E.items()}; print(len(I), 'sentences', len(T), 'vowels; SD of the levels, dB: man %.2f, voice' % T.std(), {f: round(float(v.std()), 2) for f, v in E.items()}, '; error against the man', {f: round(float((v - T).std()), 2) for f, v in E.items()})
if 0. in E and 1. in E: Y = E[1.] - E[0.]; print('dB of sound for each dB of input %.2f (r %.2f); share of the missing part of the level that comes %.2f' % (U @ Y / (U @ U), np.corrcoef(U, Y)[0, 1], (T - E[0.]) @ Y / ((T - E[0.]) @ (T - E[0.]))))
k = [f for f in K if f > 0]
if len(k) > 2: p = np.polyfit(k, [np.mean((E[f] - T) ** 2) for f in k], 2); print('least error at the factor %.2f' % (-p[1] / 2 / p[0]))
