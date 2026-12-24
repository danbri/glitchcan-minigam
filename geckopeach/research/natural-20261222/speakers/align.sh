#!/bin/bash
# align.sh <spk> <man|woman>: phone times by HMM of this speaker (ctrl/align.py), planner tracks (step 3 of 4).
# The HMM learns from no T20 and V sentence; for bdl it learns only from the first 620 (as before) and those keep their old times.
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1; W=/home/user/wt-diff-dl; S=$W/r3spk; H=$(cd $(dirname $0); pwd); s=$1; d=$S/$s
nt=$(python3 -c "
import json,sys; s='$s'; I=[r['id'] for r in json.load(open('$d/wav/ref.json'))]; T=[i[4:] for i in open('$W/t20.txt').read().split()+open('$H/../pros/data/v20.txt').read().split()]
print(','.join(i for i in I if (i[4:]>'b0148' if s=='bdl' else i[4:] in T)))")
nice -n 10 python3 $H/../ctrl/align.py $d/wav $d/al.json --notrain $nt || exit 1
python3 - $s <<'P'
import json, sys, os, numpy as np
s = sys.argv[1]; d = f'/home/user/wt-diff-dl/r3spk/{s}/'; A = json.load(open(d + 'al.json')); R = json.load(open(d + 'wav/ref.json'))
if s == 'bdl':
    O = json.load(open('/home/user/wt-diff-dl/ctrl/al.json')); f = lambda a: {q[2]: q[1] for q in a if q[2] >= 0}; v = np.array([abs(f(A[i])[k][0] - f(O[i])[k][0]) for i in O for k in f(O[i])]); print('old sentences, new run against old run: %d of %d, |start| mean %.2f ms, over 10 ms %.2f %%; the old times stay' % (sum(i in A for i in O), len(O), 1e3 * v.mean(), 100 * (v > .01).mean())); A.update(O); json.dump(A, open(d + 'al.json', 'w'))
for r in R:
    a = {q[2]: q[1] for q in A[r['id']] if q[2] >= 0}
    for i, p in enumerate(r['phones']): p['t0'], p['t1'] = a[i][0], a[i][3]
os.makedirs(d + 'ref', exist_ok=True); json.dump(R, open(d + 'ref/ref.json', 'w'))
P
for v in man $([ $2 = woman ] && echo woman); do nice -n 10 node $H/plan.mjs $v $d/ref/ref.json $d/plan-$v.json; done; nice -n 10 python3 $H/quality.py $s
