#!/bin/bash
# eval3.sh <name> <net.pkl> [tube]: from text by the page's code -> r3net/v/<name>; recorded (repaired) times by Python -> r3net/r/<name>; scores.  The first folder of each table is the control.
cd $(dirname $0); W=/home/user/wt-diff-dl/r3net; export TF_CPP_MIN_LOG_LEVEL=2; N="nice -n 10"; G=/home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py; n=$1; x=""; [ "$3" = 46 ] && x="--sections 46 --fixlen"
mkdir -p $W/bin $W/v $W/r; $N python3 ../../../tools/export-net.py $2 $W/bin/$n.bin --bits 8 $x | cut -c1-120
$N node ../join/say.mjs $W/bin/$n.bin /home/user/wt-diff-dl/port/val-text.json $W/v/$n; $N python3 render3.py $2 $W/data-rel2.pkl $W/r/$n val
$N python3 $G --sets $W/v 2>/dev/null | grep -v old; $N python3 $G --sets $W/r 2>/dev/null | grep -v old
