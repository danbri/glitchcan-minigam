#!/bin/bash
# from text, V + M, four renders, a network with habits at the amounts of rule B3; then the direct measures.  stepB.sh <z0> [amounts]
cd $(dirname $0); W=/home/user/wt-diff-dl/g4man; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; N="nice -n 10"; z=$1; shift; P=$(pgrep -f "^python3 train6.py $W/run"); [ -n "$P" ] && kill -STOP $P
for a in ${*:-0 1 0.7 0.5}; do ./eval6.sh $z-a$a nets/$z.pkl --habits $W/bank8.json --amount $a; $N python3 spread.py $W/vm/$z-a$a-s0 | tail -1; done
for m in true zero; do $N python3 render6.py nets/$z.pkl $W/rec/$z-$m val $W/z8.pkl $m; done; $N python3 ../r3net/voicing_tmp.py $W/rec/$z-true $W/rec/$z-zero; $N python3 spread.py $W/rec/$z-true $W/rec/$z-zero
$N python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets $W/rec 2>/dev/null | grep "^$z"; [ -n "$P" ] && kill -CONT $P; echo DONE
