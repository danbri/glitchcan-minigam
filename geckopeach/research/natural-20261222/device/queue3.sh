#!/bin/bash
cd $(dirname $0); W=/home/user/wt-diff-dl/device; R=$W/rec; while ! grep -q "HALF" $W/queue2.log; do sleep 1; done
./devscore.sh swap.json $R/man $R/a1 $R/h1 $R/swap/h1-2500-a1 $R/swap/a1-2500-h1 $R/swap/h1-1000-a1 $R/swap/a1-400-h1 $R/swap/h1-400-a1 $R/g0 $R/d0
