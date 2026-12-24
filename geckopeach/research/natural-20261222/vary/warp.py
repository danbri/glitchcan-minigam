"""Does the judge hear natural lengths? Recordings of 60 training sentences, phone lengths changed by PSOLA (Praat).   python3 warp.py <out folder>
w0: PSOLA, no change;  usual: the unpredictable part of each length (both aligners, train.py) taken away;  double: the same part added again (the same size of change);  shuffled: taken away and given to other phones of the sentence"""
import sys, os, json, pickle, numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
S = '/home/user/wt-diff-dl/vary'; F = json.load(open(S + '/feats.json')); M = pickle.load(open(S + '/man.pkl', 'rb')); I = [i for i in F if M[i]['split'] == 'train']; qd, q2 = (pickle.load(open(f'{S}/oof-{k}.pkl', 'rb'))[:, 0] for k in ('dur', 'dur2')); o = np.r_[0, np.cumsum([len(F[i]['ph']) for i in I])]; ln = lambda t: np.log(np.maximum(t[:, 1] - t[:, 0], .01) / .08) / .5; g = np.random.default_rng(4); out = sys.argv[1]
for n in np.sort(g.permutation(len(I))[:60]):
    i = I[n]; t, t2 = M[i]['t'], M[i]['t2']; a = slice(o[n], o[n + 1]); e1 = ln(t) - qd[a]; e2 = ln(np.nan_to_num(t2)) - q2[a]; ed = np.where(np.isfinite(t2[:, 0]), .15 * e1 + .69 * e2, .46 * e1); ed = np.clip(ed - ed.mean(), -2, 2); x, fs = sf.read(f'/home/user/wt-diff-dl/r3spk/bdl/wav/{i}.wav'); s = parselmouth.Sound(x, fs); T = s.duration
    for name, d in dict(w0=0 * ed, usual=-ed, double=ed, shuffled=g.permutation(ed) - ed).items():
        f = np.exp(.5 * d); m = call(s, 'To Manipulation', .005, 60, 300); k = call('Create DurationTier', 'd', 0, T); L = [(0., 1.)]
        for (u, v), r in zip(t, f): L += [(u + .002, r), (max(u + .003, v - .002), r)]
        for u, r in L + [(T, 1.)]: call(k, 'Add point', float(min(max(u, 0), T)), float(np.clip(r, .3, 3)))
        call([m, k], 'Replace duration tier'); y = call(m, 'Get resynthesis (overlap-add)').values[0]; os.makedirs(f'{out}/{name}', exist_ok=True); sf.write(f'{out}/{name}/{i}.wav', y, fs)
