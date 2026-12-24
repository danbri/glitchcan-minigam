#!/bin/bash
# eval5.sh <name> <net.pkl> [vm|t20]: from text by the page's code (8 bit), seeds 0 to 3 -> signal/<set>/<name>-s<seed>; recorded times on V (or T20) -> signal/<set>r/<name>; scores (gate/score.py)
# SAY = the renderer; the scores of 2026-12-24 used the page code of commit 8507dcc7b (before the merge of the new timing), those of scores-page.json the code of this branch
cd $(dirname $0); W=/home/user/wt-diff-dl/signal; export TF_CPP_MIN_LOG_LEVEL=2; N="nice -n 10"; n=$1; s=${3:-vm}; T=$W/$s.json; mkdir -p $W/bin $W/$s $W/${s}r
[ -f $W/bin/$n.bin ] || $N python3 ../../../tools/export-net.py $2 $W/bin/$n.bin --bits 8 | cut -c1-120
for k in 0 1 2 3; do [ -f $W/$s/$n-s$k/info.json ] || $N node ${SAY:-../join/say.mjs} $W/bin/$n.bin $T $W/$s/$n-s$k seed=$k; done
P=$2; [ $P = x ] && { P=$W/run/$n/ema.pkl; [ $n = k8 ] && P=$W/k8.pkl; }; [ -d $W/${s}r/$n ] || $N python3 ../r3net/render3.py $P $W/data-rel2.pkl $W/${s}r/$n $([ $s = vm ] && echo val || echo t20)
$N python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets $W/$s 2>/dev/null | grep "$n-s"; $N python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets $W/${s}r 2>/dev/null | grep "^$n "
