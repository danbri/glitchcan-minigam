#!/bin/bash
# devscore.sh <out.json> <folder of V sounds> ...: clean and behind the three devices, ear of each (one render at recorded times); scores -> out.json by gather form
cd $(dirname $0); W=/home/user/wt-diff-dl/device; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1; N="nice -n 10"; o=$1; shift; mkdir -p $W/vr-dev $W/vr
for d in $@; do n=$(basename $d); [ -f $W/vr-dev/$n-s0+both/score.json ] && continue; $N python3 ../sigchk/device.py $W/vr-dev $n-s0=$d; $N python3 scoreall.py $W/vr-dev/$n-s0+*; rm $W/vr-dev/$n-s0+*/*.wav; mkdir -p $W/vr-dev/$n-s0; mv $W/vr-dev/$n-s0+none/score.json $W/vr-dev/$n-s0/; rmdir $W/vr-dev/$n-s0+none; done
python3 gather.py $W/vr $o; echo DEVDONE
