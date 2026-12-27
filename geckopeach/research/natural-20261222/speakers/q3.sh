#!/bin/bash
# After q2.sh: data files, then the start values of the voice constants. One process at a time.
cd $(dirname $0); export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 TF_CPP_MIN_LOG_LEVEL=2; L=/home/user/wt-diff-dl/r3spk/log; P=${LOOK:-/tmp/look}
for p in "rms man" "slt woman" "clb woman"; do set -- $p; while ! grep -q "worst short" $L/align-$1.log 2> /dev/null; do sleep 4; done; nice -n 10 python3 check.py > $L/check.log 2>&1; nice -n 10 python3 look.py $1 $P > $L/look-$1.log 2>&1; nice -n 10 python3 make.py $1 $2 > $L/make-$1.log 2>&1; done
while pgrep -f natural-20261222/speakers/none > /dev/null; do sleep 3; done
for s in bdl rms slt clb; do nice -n 10 python3 fit.py $s --steps ${N:-400} > $L/fit-$s.log 2>&1; done
