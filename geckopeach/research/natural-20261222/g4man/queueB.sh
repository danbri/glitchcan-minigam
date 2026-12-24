#!/bin/bash
# queueB.sh: z0 (habits), then g1, then z1
cd $(dirname $0); W=/home/user/wt-diff-dl/g4man; export TF_CPP_MIN_LOG_LEVEL=2
until grep -q ^DONE $W/stepA.log; do sleep 2; done
for r in ${RUNS:-z0 g1 z1}; do z=; [ ${r:0:1} = z ] && z="--z $W/z8.pkl"; nice -n 10 python3 train6.py $W/run/$r --steps 3000 --seed ${r:1:1} --hub 5.7 --layers 7 --band .23 $z > $W/run/$r.log 2>&1; [ -f $W/hold ] && break; done; echo DONEB
