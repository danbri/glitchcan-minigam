#!/bin/bash
# waits for the end of a0, then d0 before g0
cd $(dirname $0); W=/home/user/wt-diff-dl/device; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1
while ! grep -q "READY a0" $W/queue1.log; do sleep 1; done; pkill -P $1 -f evald.sh; kill $1; for p in $(pgrep -f "$W/bin/g0.bin"); do kill $p; done; rm -rf $W/bin/g0.bin $W/vm/g0-s0
./evald.sh d0 nets/d0.pkl g0 ../g4man/nets/g0.pkl; echo HALF
