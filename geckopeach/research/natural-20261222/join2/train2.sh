#!/bin/bash
# train2.sh <steps>: J1 (with the level), then J0 (level always 0): the same steps and seed
cd $(dirname $0)/../r3net; J=/home/user/wt-diff-dl/join2; export TF_CPP_MIN_LOG_LEVEL=2; mkdir -p $J/run
for v in "J1 $J/lev.pkl" "J0 0"; do set -- $v $S; nice -n 10 python3 train3.py $J/run/$1 --start $J/k8.pkl --steps ${STEPS:-6000} --rc .01 --valve --data data-rel2.pkl --level $2 --lw .5 > $J/run/$1.log 2>&1; done; date -u
