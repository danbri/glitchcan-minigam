#!/bin/bash
# waits for the distance test, then the size of the gradient with the random device
cd $(dirname $0); W=/home/user/wt-diff-dl/device; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; while pgrep -f device/dist.json > /dev/null; do sleep 3; done
nice -n 10 python3 train7.py $W/run/weigh --hub 1 --band .23 --dev 1 --layers 7 --seed 0 --weigh hub > $W/weigh.log 2>&1; echo WEIGHED >> $W/weigh.log
