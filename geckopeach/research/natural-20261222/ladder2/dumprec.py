"""Recorded phone times, pulses and releases of sentences as inputs for sayrec.mjs.   python3 dumprec.py <out.json> <id,id,...> [folder of fitrec.py]
With the folder: also the fitted tracks (raw) and the fitted pulses. The recording itself is not in the file."""
import json, pickle, sys, numpy as np
W = '/home/user/wt-diff-dl/'; D = pickle.load(open(W + 'signal/data-rel2.pkl', 'rb')); P = json.load(open(W + 'r3spk/bdl/plan-man.json')); o = {}
for i in sys.argv[2].split(','):
    d = D[i]; o[i] = dict(dur=d['dur'], al=[[p[0], p[1][0], p[1][3], p[2]] for p in d['al']], gci=[float(x) for x in d['gci']], rel=d['rel'], **{k: P[i][k] for k in ('w', 'x', 'src')})
    if len(sys.argv) > 3: z = np.load(f'{sys.argv[3]}/{i}.npz'); o[i].update(raw=z['raw'].astype(float).round(5).tolist(), gci=z['gci'].tolist())
json.dump(o, open(sys.argv[1], 'w'))
