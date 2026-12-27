#!/bin/bash
# d0, the scores of its pair, then d1 if the file `stop` is not there, then the rest
cd $(dirname $0); W=/home/user/wt-diff-dl/device; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; T() { nice -n 10 python3 train7.py $W/run/d$1 --steps 3000 --seed $1 --hub 5.6 --layers 7 --band .23 --dev 1 > $W/run/d$1.log 2>&1; }
T 0; ./evald.sh a0 ../signal/nets/a0.pkl g0 ../g4man/nets/g0.pkl d0 $W/run/d0/ema.pkl; echo HALF
[ -f $W/stop ] && exit; T 1; ./evald.sh d1 $W/run/d1/ema.pkl a1 ../signal/nets/a1.pkl g1 ../g4man/nets/g1.pkl; echo DONEQ
