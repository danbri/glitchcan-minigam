#!/bin/bash
cd $(dirname $0); W=/home/user/wt-diff-dl/device; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; while ! grep -q DEVDONE $W/queue4.log; do sleep 1; done
nice -n 10 python3 train7.py $W/run/weigh --hub 1 --layers 7 --gate --hcut 2500 --weigh hub > $W/weigh-hcut.log 2>&1; echo WEIGHED3 >> $W/weigh-hcut.log
