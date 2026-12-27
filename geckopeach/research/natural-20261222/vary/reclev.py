"""Recorded times and pitch of V with the level of the man as the input of the network.   python3 reclev.py   -> v-none.json, v-true.json, v-shuf.json (levels changed between the vowels), v-half.json (half of the true level) for play.mjs"""
import json, numpy as np, levdata as LD
S = LD.S; J = json.load(open(S + '/rec-in.json')); m = json.load(open(S + '/levmean.json')); I = [i for i in J if LD.M[i]['split'] == 'V']; g = np.random.default_rng(6); o = dict(none={}, true={}, shuf={}, half={})
for i in I:
    k, x = LD.levels(i, m); t = LD.M[i]['t'][k].ravel().tolist()
    for n, v in dict(none=None, true=x, shuf=g.permutation(x), half=x / 2).items(): o[n][i] = J[i] if v is None else {**J[i], 'one': {**J[i]['one'], 'level': dict(t=t, v=np.repeat(v, 2).tolist())}}
for n in o: json.dump(o[n], open(f'{S}/v-{n}.json', 'w'))
print(len(I), 'sentences, SD of the level in a sentence %.2f' % np.mean([np.std(q['one']['level']['v']) for q in o['true'].values()]))
