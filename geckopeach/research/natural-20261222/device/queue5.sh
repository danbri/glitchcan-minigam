#!/bin/bash
# repair round: m0, its scores, m1 if the file `stop` is not there
cd $(dirname $0); W=/home/user/wt-diff-dl/device; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; T() { nice -n 10 python3 train7.py $W/run/m$1 --steps 3000 --seed $1 --hub 6.0 --layers 7 --hcut 2500 --gate --cell .333 --pstep 6.3 > $W/run/m$1.log 2>&1; cp $W/run/m$1/ema.pkl nets/m$1.pkl; cp $W/run/m$1/log.json logs/m$1.json; }
T 0; ./evald.sh m0 nets/m0.pkl; echo HALF
[ -f $W/stop ] && exit; T 1; ./evald.sh m1 nets/m1.pkl a1 ../signal/nets/a1.pkl g1 ../g4man/nets/g1.pkl; echo DONEQ
