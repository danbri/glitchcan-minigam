#!/bin/bash
cd $(dirname $0); W=/home/user/wt-diff-dl/device; R=$W/rec; while [ ! -f $W/weigh2.done ]; do sleep 1; done; ./devscore.sh swap.json $R/swap/h0-2500-a0 $R/swap/g0-2500-a0 $R/swap/h1-2500-man $R/swap/a0-2500-man $R/a0 $R/h0
