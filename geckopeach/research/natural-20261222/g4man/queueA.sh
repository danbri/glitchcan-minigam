#!/bin/bash
# the two trainings of part A, one after the other
cd $(dirname $0); W=/home/user/wt-diff-dl/g4man; export TF_CPP_MIN_LOG_LEVEL=2
for s in 0 1; do nice -n 10 python3 train6.py $W/run/g$s --steps 3000 --seed $s --hub 5.7 --layers 7 --band .23 > $W/run/g$s.log 2>&1; done; echo DONEA
