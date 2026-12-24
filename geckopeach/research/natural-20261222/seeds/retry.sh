#!/bin/bash
# retry.sh <seed> ...: second half of the control again with seed + 10, if its last held-out test has an accident (README.md section 3) -> run/c<seed>b
cd $(dirname $0)/../r3net; W=/home/user/wt-diff-dl/seeds/run; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 XLA_FLAGS="--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1"
while [ $(grep -c ALLDONE $W/queue.log) -lt 2 ]; do sleep 3; done
for s in $@; do python3 ../seeds/accident.py c$s | grep -q ACCIDENT || continue; nice -n 10 python3 train3.py $W/c${s}b --start $W/c$s-a/ema.pkl --steps 3000 --seed $((s + 10)) --rc .01 --data ../seeds/data-r.pkl > $W/c${s}b.log 2>&1; echo c${s}b $(date -u +%H:%M) code $? >> $W/queue.log; done; echo ALLDONE >> $W/queue.log
