#!/bin/bash
# many.sh <name> ...: V from text by the page's code with seeds 1 to 3 (seed 0 = r3net/v/<name>) -> r3net/sd/<name>-s<seed>; scores; then many.py <name A> <name B> ...
cd $(dirname $0)/../join; W=/home/user/wt-diff-dl/r3net; mkdir -p $W/sd; for n in $@; do b=$W/bin/$n.bin; [ $n = y574 ] && b=../../../data/net-man2.bin; for s in 1 2 3; do [ -f $W/sd/$n-s$s/info.json ] || nice -n 10 node say.mjs $b /home/user/wt-diff-dl/port/val-text.json $W/sd/$n-s$s seed=$s > /dev/null; done; done
nice -n 10 python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets $W/sd > /dev/null 2>&1
