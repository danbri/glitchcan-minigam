"""Which knobs do something: for each knob of knobtable.py, on how many of the 150 screen sentences the plan or the render
changes. Planner knobs: the fingerprint (plan() only, no render). Render-time knobs (always a new fingerprint): the samples
of 4 sentences. Out: <WORK>/live.json {knob: share of sentences changed}, <WORK>/knobtable.json."""
import json, os, sys
import numpy as np
import knobtable, lossrun, sets
T = knobtable.table(); json.dump(T, open(os.path.join(lossrun.WORK, 'knobtable.json'), 'w'), indent=0)
R = lossrun.Runner('live')
I = sets.MAP + sets.VAL[40:] + sets._o[110:]
base = {i: R.fp({}, sets.S150[i]) for i in I}
raw = {i: R.audio({}, sets.S150[i]) for i in I[:4]}
out = {}
for k, (v, a, b, lo, hi) in T.items():
    x = b if b is not None else a
    ch = [R.fp({k: x}, sets.S150[i]) != base[i] for i in I[:12]]
    if all(ch) :
        r = [not np.array_equal(R.audio({k: x}, sets.S150[i]), raw[i]) for i in I[:4]]
        if not any(r): out[k] = 0.0; print('dead (samples equal)', k, flush=True); continue
        out[k] = 1.0; continue
    ch += [R.fp({k: x}, sets.S150[i]) != base[i] for i in I[12:]]
    y = a if b is not None and a is not None else None
    if not any(ch) and y is not None: ch = [R.fp({k: y}, sets.S150[i]) != base[i] for i in I]
    out[k] = float(np.mean(ch))
    if out[k] < 0.1: print(k, out[k], flush=True)
json.dump(out, open(os.path.join(lossrun.WORK, 'live.json'), 'w'), indent=0)
print(len(out), 'live', sum(v > 0 for v in out.values()))
