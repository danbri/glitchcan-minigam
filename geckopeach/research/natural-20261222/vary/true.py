"""Test of the control itself: recorded times and pitch, with the TRUE effort of the man (man minus voice, each vowel), and the same values shuffled inside the sentence.   python3 true.py <scratch>
-> t0.json (no effort), t1.json (true), t2.json (shuffled) for play.mjs: 60 sentences (V and 40 of the training)"""
import sys, json, pickle, numpy as np
S = sys.argv[1].rstrip('/'); J = json.load(open(S + '/rec-in.json')); M = pickle.load(open(S + '/man.pkl', 'rb')); V = pickle.load(open(S + '/rec0/lev.pkl', 'rb')); VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); I = [i for i in J if M[i]['split'] == 'V']; T = [i for i in J if M[i]['split'] == 'train']; g = np.random.default_rng(3); I += [T[k] for k in np.sort(g.permutation(len(T))[:40])]; db, cons = 6.3, .45
def level(ph, d):
    k = [j for j, p in enumerate(ph) if p['p'] in VOW]; t, v = [], []
    for j, x in zip(k, d / db):
        if v: t.append((t[-1] + ph[j]['t0']) / 2); v.append(cons * (v[-1] + x) / 2)
        t += [ph[j]['t0'], max(ph[j]['t0'] + .001, ph[j]['t1'])]; v += [float(x)] * 2
    return dict(t=t, v=v, rd=-1, noise=.55)
o = [{}, {}, {}]
for i in I:
    ph = J[i]['one']['phones']; k = [j for j, p in enumerate(ph) if p['p'] in VOW]; d = (M[i]['lev'] - V[i]['lev'])[k]; d = np.clip(np.nan_to_num(d - np.nanmean(d)), -9, 9); o[0][i] = J[i]; o[1][i] = {**J[i], 'one': {**J[i]['one'], 'level': level(ph, d)}}; o[2][i] = {**J[i], 'one': {**J[i]['one'], 'level': level(ph, g.permutation(d))}}
for k in range(3): json.dump(o[k], open(f'{S}/t{k}.json', 'w'))
