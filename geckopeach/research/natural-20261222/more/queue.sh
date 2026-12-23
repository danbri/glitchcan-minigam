#!/bin/bash
# the four trainings one after the other; a second start goes on from the last state
cd $(dirname $0); W=/home/user/wt-diff-dl/more/run; export TF_CPP_MIN_LOG_LEVEL=2
for s in 0 1; do for d in all old; do nice -n 10 python3 train4.py $W/$d-s$s --set $d --seed $s >> $W/$d-s$s.log 2>&1 || echo "$d-s$s stopped, code $?"; date -u; done; done; echo ALLDONE
