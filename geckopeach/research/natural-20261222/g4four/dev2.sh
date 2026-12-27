#!/bin/bash
# Extra of the device test: the woman with four renders, and K6 with the new network (one render).  dev2.sh <texts-s.json>
cd $(dirname $0); W=/home/user/wt-diff-dl/g4four; export OMP_NUM_THREADS=1 TF_CPP_MIN_LOG_LEVEL=2; N="nice -n 10"; O=$W/dev
r() { [ -f $O/s/$1/info.json ] || $N node ../join/say.mjs $2 $3 $O/s/$1 seed=$4 voice=$5 > /dev/null; }; T=$1
for k in 1 2 3; do r nw-s$k $W/bin/fin.bin $T $k wr7; r ow-s$k $W/old-voices.bin $T $k woman; done; r k6 $W/bin/c2.bin $T 0 K6
$N python3 device.py $O $(for k in 1 2 3; do echo nw-s$k=$O/s/nw-s$k ow-s$k=$O/s/ow-s$k; done) k6=$O/s/k6
for k in room both none speaker; do for v in new:nw old:ow; do ln -sfn $O/${v%:*}-woman+$k $O/4${v%:*}+$k-s0; for s in 1 2 3; do ln -sfn $O/${v#*:}-s$s+$k $O/4${v%:*}+$k-s$s; done; done; done
for k in room both; do $N python3 ../speakers/score4.py --pair $O/4old+$k $O/4new+$k 2>&1 | grep -v -i warn; done; for k in none speaker room both; do $N python3 ../speakers/score4.py --pair $O/old-woman+$k $O/k6+$k 2>&1 | grep -v -i warn; done; echo END2
