"""The numbers of collect.py, one utterance on each line, for rows.mjs.   python3 lines.py <file.pkl> ... | node rows.mjs ...     PART=n/m: only the readers n, n + m, ..."""
import json, pickle, sys, numpy as np
for f in sys.argv[1:]:
    for r in pickle.load(open(f, 'rb')):
        st = r['st'].astype(float); ok = np.isfinite(st)
        if ok.sum() < 30: continue
        sys.stdout.write(json.dumps(dict(id=r['id'], reader=str(r['reader']), text=r['text'], words=r['words'], phones=r['phones'], t0=round(float(r['t0']), 4), t=np.flatnonzero(ok).tolist(), st=st[ok].round(2).tolist())) + '\n')
