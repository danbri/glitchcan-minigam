#!/bin/bash
# the sizes of the gradients of the new parts at the start of the repair round (k8 with gates); waits for the scores
cd $(dirname $0); W=/home/user/wt-diff-dl/device; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; while ! grep -q DEVDONE $W/queue3.log; do sleep 1; done
for q in cell pstep hub; do nice -n 10 python3 train7.py $W/run/weigh --hub 1 --layers 7 --gate --weigh $q > $W/weigh-$q.log 2>&1; done; echo WEIGHED2 > $W/weigh2.done
