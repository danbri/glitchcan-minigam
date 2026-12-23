#!/bin/bash
# t20.sh <run>: render T20 with run/<run>/best.pkl, loss, score with the gate, and the paired difference to our planner at the same phone times
cd $(dirname $0); W=/home/user/wt-diff-dl/ctrl; O=$W/snd/$1
nice -n 10 python3 render.py $W/../js/js.json $W/data.pkl ${2:-$W/run/$1/best.pkl} $O t20; nice -n 10 python3 wavloss.py $W/data.pkl $O; nice -n 10 python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py $O 2>/dev/null | grep -E "this folder|minus|limit"
python3 -c "
import json,numpy as np
f=lambda n:json.load(open('$W/snd/'+n+'/score.json'));a,b=f('$1'),f('planner2');d=np.array([np.mean(a[i]['v'][0])-np.mean(b[i]['v'][0]) for i in sorted(a) if i in b]);print('paired against our planner at the same phone times: n %d %.3f +- %.3f, better on %d'%(len(d),d.mean(),d.std(ddof=1)/len(d)**.5,(d<0).sum()))"
