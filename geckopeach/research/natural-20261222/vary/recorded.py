"""Input of play.mjs with the times and closure instants of the recordings.   python3 recorded.py <scratch folder> <out.json>"""
import sys, json, pickle
S = sys.argv[1].rstrip('/'); M = pickle.load(open(S + '/man.pkl', 'rb')); D = pickle.load(open('/home/user/wt-diff-dl/r3spk/data/bdl.pkl', 'rb')); F = json.load(open(S + '/feats.json')); T = {r['id']: r['text'] for r in json.load(open(S + '/ref.json'))}; B = json.load(open(S + '/breaks.json')); o = {}
for i, q in M.items():
    if i not in D: continue
    b = list(B[i]); b[-1] = 1; o[i] = dict(text=T[i], one=dict(phones=[dict(p=p['p'], t0=round(float(a), 4), t1=round(float(z), 4)) for p, (a, z) in zip(F[i]['ph'], q['t'])], breaks=b, pulses=[round(float(g), 6) for g in D[i]['gci']], dur=round(float(D[i]['dur']), 4)))
json.dump(o, open(sys.argv[2], 'w')); print(len(o))
