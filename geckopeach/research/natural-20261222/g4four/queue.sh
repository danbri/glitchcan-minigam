#!/bin/bash
# The four runs one after the other: with HuBERT and control for each seed. A run that stopped goes on from its last state.
cd $(dirname $0); W=/home/user/wt-diff-dl/g4four; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MALLOC_ARENA_MAX=2
for s in 0 1; do for r in h a; do n=$r$s; mkdir -p $W/run/$n; grep -q '"step": 3000' $W/run/$n.log 2> /dev/null && continue
nice -n 10 python3 train.py $W/run/$n --seed $s $([ $r = h ] && echo --hub --hear bdl,rms,slt,clb,b50,r44,s33,s39,c35) >> $W/run/$n.log 2>&1; done; done; echo TRAINED
