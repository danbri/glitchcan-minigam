#!/bin/bash
# after a training: recorded times, voicing, spread, from text, scores, hiss.  stepA.sh <name> <net.pkl>
cd $(dirname $0); W=/home/user/wt-diff-dl/g4man; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; N="nice -n 10"; n=$1; p=$2
[ -d $W/rec/$n ] || $N python3 render6.py $p $W/rec/$n val
$N python3 ../r3net/voicing_tmp.py $W/rec/$n; $N python3 spread.py $W/rec/$n
./eval6.sh $n $p; $N python3 hiss.py $W/man $W/vm/$n-s0; $N python3 spread.py $W/vm/$n-s0
