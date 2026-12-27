"""The factor of the level input (rule 11), from training sentences.   python3 calib.py make | fit   (make -> k-<factor>.json for play.mjs -> rk/<factor>)"""
import sys, json, numpy as np, levdata as LD
S = LD.S; m = json.load(open(S + '/levmean.json')); K = [0, 1, 1.5, 2, 2.5]
if sys.argv[1] == 'make':
    J = json.load(open(S + '/rec-in.json')); I = sorted(i for i in J if LD.M[i]['split'] == 'train'); I = [I[k] for k in np.sort(np.random.default_rng(8).permutation(len(I))[:60])]
    for f in K:
        o = {}
        for i in I: k, x = LD.levels(i, m); o[i] = {**J[i], 'one': {**J[i]['one'], 'level': dict(t=LD.M[i]['t'][k].ravel().tolist(), v=np.repeat(f * x, 2).tolist())}}
        json.dump(o, open(f'{S}/k-{f}.json', 'w'))
else:
    sys.argv[1] = S; import soundfile as sf, data as DT, direct as D, glob, os
    I = [os.path.basename(p)[:-4] for p in sorted(glob.glob(S + '/rk/0/*.wav'))]; c = lambda v: v - np.nanmean(v); E = {f: [] for f in K}; R = []
    for i in I:
        k, x = LD.levels(i, m); t = LD.M[i]['t'][k]; r = c(LD.M[i]['lev'][k])
        for f in K: w = D.prep(*sf.read(f'{S}/rk/{f}/{i}.wav')); E[f].append(np.mean((c(np.array([DT.colour(w, a, b)[0] for a, b in t])) - r) ** 2))
    e = {f: np.sqrt(np.mean(E[f])) for f in K}; q = np.polyfit(K[1:], [np.mean(E[f]) for f in K[1:]], 2); print(len(I), 'sentences; error of the vowel level, dB:', {f: round(float(v), 2) for f, v in e.items()}, 'least at factor %.2f' % (-q[1] / 2 / q[0]))
