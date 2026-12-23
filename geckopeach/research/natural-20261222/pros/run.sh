#!/bin/bash
# q.sh <set: v|t20> <ids> <name> ...   render vp-<name>.json, score
cd /home/user/wt-diff-dl/pros; S=/home/user/wt-pros/geckopeach/research/natural-20261222/pros; set=$1; ids=$2; shift 2
for n in "$@"; do [ -d $set/$n ] || TF_CPP_MIN_LOG_LEVEL=2 nice -n 10 python3 $S/say.py ${PRE:-vp}-$n.json $set/$n --ids $ids 2>&1 | grep -v Warn | tail -3; done
nice -n 10 python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets $set 2>/dev/null | grep -v "old ref"
(cd $set; nice -n 10 python3 $S/cmp.py ${BASE:-rules} "$@" 2>/dev/null)
nice -n 10 python3 $S/pitchsd.py $(for n in ${BASE:-rules} "$@"; do echo $set/$n; done)
echo DONE; date -u
