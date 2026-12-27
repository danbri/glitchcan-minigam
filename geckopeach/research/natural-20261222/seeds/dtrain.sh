#!/bin/bash
# dtrain.sh <seed> ...: control of rule S9: second half with a third of the rates -> run/d<seed>
cd $(dirname $0)/../r3net; W=/home/user/wt-diff-dl/seeds/run; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 XLA_FLAGS="--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1"
for s in $@; do nice -n 10 python3 train3.py $W/d$s --start $W/c$s-a/ema.pkl --steps 3000 --seed $s --lr .0003 --glr .0015 --rc .01 --data ../seeds/data-r.pkl > $W/d$s.log 2>&1; echo d$s $(date -u +%H:%M) code $? >> $W/queue.log; done; echo ALLDONE >> $W/queue.log
