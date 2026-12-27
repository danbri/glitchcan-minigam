#!/bin/bash
# After q3.sh: the same fits from another start of the length (is the result the same?).
cd $(dirname $0); export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 TF_CPP_MIN_LOG_LEVEL=2; L=/home/user/wt-diff-dl/r3spk/log; while ! grep -q length_for $L/fit-clb.log 2> /dev/null; do sleep 3; done
for p in "slt .82" "clb .82" "rms .92" "bdl .92"; do set -- $p; nice -n 10 python3 fit.py $1 --steps 400 --l0 $2 --out fit-lo > $L/fitlo-$1.log 2>&1; done
