#!/bin/bash
# more.sh <name> ...: what has no rule. Rise at the release (V, recorded times, ../r3net/burst.py), words wrong on V + M (render 0, two judges, the first name = control), score2.py on V + M (render 0). After eval.sh vm <names>.
cd $(dirname $0); W=/home/user/wt-diff-dl; S=$W/seeds; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1 XLA_FLAGS="--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1"; N="nice -n 10"; mkdir -p $S/rec
for n in $@; do p=$S/run/$n/ema.pkl; [ -f $p ] || p=$W/r3net/run/$n/ema.pkl; [ -f $p ] || p=../ctrl/nets/$n.pkl; [ -d $S/rec/$n ] || $N python3 ../r3net/render3.py $p $W/r3net/data-rel2.pkl $S/rec/$n val; done
BURSTDATA=$S/data-r.pkl $N python3 ../r3net/burst.py $(for n in $@; do echo $S/rec/$n; done) > $S/burst.txt
for n in $@; do $N python3 ../../controller-20261223/measure2/score2.py $S/vm/$n-s0 --texts $W/vary/vm.json --json $S/s2-$n.json > $S/s2-$n.txt 2>/dev/null; tail -1 $S/s2-$n.txt; done
$N python3 ../join/words.py $W/vary/vm.json $(for n in $@; do echo $S/vm/$n-s0; done) 2>/dev/null > $S/words-vm.txt; cut -c1-300 $S/words-vm.txt
