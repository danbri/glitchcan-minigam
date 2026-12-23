#!/bin/bash
# eval4.sh <name> <net.pkl> <v|t>: v = V, t = T20. From text by the code of the page (8 bit) -> more/{v,t}/<name>-text; recorded (repaired) times by the Python engine -> <name>-rec. Scores: gate/score.py --sets.
cd $(dirname $0); W=/home/user/wt-diff-dl/more; export TF_CPP_MIN_LOG_LEVEL=2; N="nice -n 10"; n=$1; s=$3; T=/home/user/wt-diff-dl/port/$([ $s = v ] && echo val-text || echo t20-text).json
mkdir -p $W/$s; [ -f $W/bin/$n.bin ] || $N python3 ../../../tools/export-net.py $2 $W/bin/$n.bin --bits 8 | cut -c1-120
$N node ../join/say.mjs $W/bin/$n.bin $T $W/$s/$n-text; $N python3 ../r3net/render3.py $2 /home/user/wt-diff-dl/r3spk/data/bdl.pkl $W/$s/$n-rec $([ $s = v ] && echo val || echo t20)
$N python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets $W/$s 2>/dev/null | grep -v old
