#!/bin/bash
# render.sh <texts.json> <out dir> <net> ...: renders 0 to 3 with the page code of master (scratch sigchk/page)
S=/home/user/wt-diff-dl/sigchk; t=$1; o=$2; shift 2; mkdir -p $o
for k in 0 1 2 3; do for n in $@; do [ -f $o/$n-s$k/info.json ] || nice -n 10 node $S/page/geckopeach/research/natural-20261222/join/say.mjs $S/bin/$n.bin $t $o/$n-s$k seed=$k || echo ERROR $n $k; done; done; echo RENDERED
