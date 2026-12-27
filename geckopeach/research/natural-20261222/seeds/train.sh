#!/bin/bash
# train.sh <v|c> <seed> ...: the recipe of k8 from k2, 3,000 + 3,000 steps. v = with the valve (first as k6, then as k8), c = control: the same with no valve and no release features. -> scratch seeds/run/<v|c><seed>/ema.pkl
cd $(dirname $0)/../r3net; W=/home/user/wt-diff-dl/seeds/run; K2=/home/user/wt-diff-dl/r3net/run/k2/ema.pkl; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 XLA_FLAGS="--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1"
while [ $# -gt 1 ]; do f=$1; s=$2; shift 2; n=$f$s
  if [ $f = v ]; then a="--valve --data ../seeds/data-rel1.pkl"; b="--valve --data data-rel2.pkl"; else a="--data ../seeds/data-r.pkl"; b=$a; fi
  [ -f $W/$n/ema.pkl ] || nice -n 10 python3 train3.py $W/$n-a --start $K2 --steps 3000 --seed $s --revive --rc .01 $a > $W/$n-a.log 2>&1 && nice -n 10 python3 train3.py $W/$n --start $W/$n-a/ema.pkl --steps 3000 --seed $s --rc .01 $b > $W/$n.log 2>&1
  echo $n $(date -u +%H:%M) code $? >> $W/queue.log; done; echo ALLDONE >> $W/queue.log
