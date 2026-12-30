"""The goal: the middle reader of each kind of recording (VCTK, LibriTTS), then the mean of the two (over 11 kHz VCTK alone), and the range of each.   python3 goal.py <folder of check/levels.py> <who.json> <out.json> [sex, M]"""
import json, sys, numpy as np
KINDS = 'V: L R W Y M N NG V DH Z ZH JH B D+ D- G S SH CH F TH T+ T- K+ K- P+ P- HH'.split()
def tab(S):
    G = {}
    for k, i, n, d, *v in S: G.setdefault(k, []).append(v[:14])
    return {k: np.array(v) for k, v in G.items()}
def goal(lev, who, sex='M'):
    W = json.load(open(who)); O = {}
    for pre in 'pl':
        R = {s: json.load(open(f'{lev}/{s}.json')) for s in W if s[0] == pre and W[s]['sex'] == sex}; T = {s: tab(r['sounds']) for s, r in R.items()}; O[pre] = {}
        for k in KINDS:
            q = np.array([np.median(t[k], 0) for t in T.values() if k in t and len(t[k]) >= 2])
            if len(q) >= 3: al = np.concatenate([t[k] for t in T.values() if k in t]); O[pre][k] = dict(n=len(q), middle=np.median(q, 0).round(1).tolist(), low=np.quantile(q, .1, 0).round(1).tolist(), high=np.quantile(q, .9, 0).round(1).tolist(), weak=round(float(np.quantile(al[:, 13], .05)), 1), loud=round(float(np.quantile(al[:, 13], .95)), 1))
        O[pre]['over'] = {h: np.quantile([r['over'][h] for r in R.values()], [.1, .5, .9]).round(1).tolist() for h in ('1000', '2000', '4000', '8000')}
    O['goal'] = {}
    for k in KINDS:
        m = [np.array(O[p][k]['middle']) for p in 'pl' if k in O[p]]
        if m: g = np.mean(m, 0); g[11:13] = m[0][11:13]; O['goal'][k] = g.round(1).tolist()
    return O
if __name__ == '__main__': json.dump(goal(*sys.argv[1:3], *sys.argv[4:]), open(sys.argv[3], 'w'))
