#!/bin/bash
# mscreen.sh name json : render + UTMOS + paired diff vs base
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a3d40f7f4d2162632
cd /tmp/claude-0/s/771556418488/scratchpad/cons
n=$1; echo "$2" > $n.json
[ -f $n/woman-49.wav ] || python3 $R/geckopeach/tools/errors/render.py $R $n $n.json > $n.render.log 2>&1
[ -f $n/mos.json ] || nice -n 10 python3 -I mos.py $R $n
python3 - $n <<'PY'
import json,sys,numpy as np
d=sys.argv[1]; a=json.load(open('base/mos.json')); b=json.load(open(d+'/mos.json'))
rng=np.random.default_rng(0); idx=rng.integers(0,50,(2000,50))
print(d, ' '.join(f"{v} {np.mean(np.array(b[v])-np.array(a[v])):+.3f}±{(np.array(b[v])-np.array(a[v]))[idx].mean(1).std():.3f}" for v in a))
PY
