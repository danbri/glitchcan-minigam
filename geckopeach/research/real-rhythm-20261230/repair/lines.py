"""The numbers of collect.py as lines for rows.mjs, one utterance each.   python3 lines.py <out.jsonl> <file.pkl> ..."""
import json, pickle, sys, numpy as np
n = 0
with open(sys.argv[1], 'w') as g:
    for f in sys.argv[2:]:
        for r in pickle.load(open(f, 'rb')):
            b = r['b']; d = b[:, 1] - b[:, 0]
            if d.max() > .7 or len(b) < 6 or (r['hz10'] > 0).sum() < 30: continue
            n += 1; g.write(json.dumps(dict(id=r['id'], reader=r['reader'], phrases=r['phrases'], b=[[round(float(u) + .01, 3), round(float(v) + .01, 3)] for u, v in b], quiet=[round(q, 3) for q in r['quiet']], floor=round(r['floor'], 1), hz=[round(float(h), 1) for h in r['hz10']])) + '\n')
print(n)
