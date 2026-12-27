#!/bin/bash
# train2b.sh: 6,000 more steps for both, lower rate (rule of README.md section 2), after train2.sh: J1b from J1, J0b from J0
cd $(dirname $0)/../r3net; J=/home/user/wt-diff-dl/join2; export TF_CPP_MIN_LOG_LEVEL=2
until grep -q '"step": 6000' $J/run/J0.log; do sleep 5; done; sleep 10
for v in "J1 $J/lev.pkl" "J0 0"; do set -- $v; nice -n 10 python3 train3.py $J/run/$1b --start $J/run/$1/ema.pkl --steps 6000 --seed 1 --lr .0004 --glr .002 --rc .01 --valve --data data-rel2.pkl --level $2 --lw .5 > $J/run/$1b.log 2>&1; done; date -u
