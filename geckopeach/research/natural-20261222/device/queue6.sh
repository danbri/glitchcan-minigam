#!/bin/bash
cd $(dirname $0); W=/home/user/wt-diff-dl/device; R=$W/rec; ./devscore.sh swap.json $R/m0 $R/swap/m0-2500-a0 $R/swap/a0-2500-m0 $R/m0-gate $R/m0-noise
./evald.sh g1 ../g4man/nets/g1.pkl a1 ../signal/nets/a1.pkl; echo DONEQ
