"""Loader.  from load import load;  D, tr, va, te = load(['bdl', 'rms', 'slt', 'clb'])
D: {id: fields} for all speakers in one dict (ids do not collide: slt-a0001); tr: training ids; va, te: {speaker: 20 ids} for V and T20. A test at import time refuses sealed sentences and test texts in tr.
planner='own': the women get the tracks of the woman's planner in pr (default: the man's planner for all, as in data.pkl)."""
import pickle, json, os
S = '/home/user/wt-diff-dl/r3spk/'
def load(spk=('bdl', 'rms', 'slt', 'clb'), planner='man'):
    D = {}; T = {i[4:] for i in open(S + '../t20.txt').read().split()}; V = {i[4:] for i in open(os.path.dirname(os.path.abspath(__file__)) + '/../pros/data/v20.txt').read().split()}
    for s in spk: D.update(pickle.load(open(S + f'data/{s}.pkl', 'rb')))
    if planner == 'own':
        for d in D.values(): d['pr'] = d.get('prw', d['pr'])
    q = lambda w, s: [i for i in D if D[i]['split'] == w and D[i]['speaker'] == s]; tr = [i for i in D if D[i]['split'] == 'train']; assert not {i[4:] for i in tr} & (T | V) and max(i[4:] for i in D) <= 'b0450'
    return D, tr, {s: q('V', s) for s in spk}, {s: q('T20', s) for s in spk}
if __name__ == '__main__':
    import sys, numpy as np
    spk = sys.argv[1:] or ['bdl', 'rms', 'slt', 'clb']; D, tr, va, te = load(spk); print(len(D), 'sentences', len(tr), 'training', {s: (len(va[s]), len(te[s])) for s in spk}, 'keys', list(D[tr[-1]]))
    for s in spk:
        I = [i for i in tr if D[i]['speaker'] == s]; g = [len(D[i]['gci']) / D[i]['dur'] for i in I]; f = np.concatenate([D[i]['flt'][:, 12] for i in I]); print(s, len(I), '%.1f min' % (sum(D[i]['dur'] for i in I) / 60), 'longest %.1f s' % max(D[i]['dur'] for i in I), 'instants for a second: mean %.0f, max %.0f' % (np.mean(g), max(g)), 'pitch feature median %.2f sd %.2f' % (np.median(f), f.std()), 'finite', all(np.isfinite(D[i][k]).all() for i in I for k in ('x', 'flt', 'pr', 'gci')), 'order', all((np.diff(D[i]['gci']) > 0).all() for i in I))
