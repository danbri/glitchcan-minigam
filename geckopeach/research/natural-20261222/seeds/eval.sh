#!/bin/bash
# eval.sh <vm|t20> <name> ...: from text by the page's code (8 bit), four renders (seeds 0 to 3) -> scratch seeds/<set>/<name>-s<0..3>, and their scores (gate/score.py: both references). Networks: seeds/run/<name>/ema.pkl, or r3net/run/<name>, or y574
cd $(dirname $0); W=/home/user/wt-diff-dl; S=$W/seeds; s=$1; shift; T=$W/vary/vm.json; [ $s = t20 ] && T=$W/port/t20-text.json; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; N="nice -n 10"; mkdir -p $S/bin $S/$s
for n in $@; do p=$S/run/$n/ema.pkl; [ -f $p ] || p=$W/r3net/run/$n/ema.pkl; [ -f $p ] || p=../ctrl/nets/$n.pkl
  [ -f $S/bin/$n.bin ] || $N python3 ../../../tools/export-net.py $p $S/bin/$n.bin --bits 8 | cut -c1-100
  for k in 0 1 2 3; do [ -f $S/$s/$n-s$k/info.json ] || $N node ../join/say.mjs $S/bin/$n.bin $T $S/$s/$n-s$k seed=$k > /dev/null; done; done
$N python3 ../../controller-20261223/gate/score.py --sets $S/$s --save $S/$s.json 2>/dev/null | grep -v old
