#!/bin/bash
# ear.sh <out folder> <texts.json> "<seeds>" <name>=<voice>=<timing file or -> ...   sounds of the page's code (weights: voices.json, h1t) for each seed; - = as today (data/net-voices.bin with data/prosody-man.json); then the scores
cd $(dirname $0); W=/home/user/wt-diff-dl/g4women; export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 TF_CPP_MIN_LOG_LEVEL=2; O=$1; T=$2; K=$3; shift 3
for k in $K; do for a in "$@"; do IFS== read n v p <<< "$a"; d=$O/$n-s$k; mkdir -p $d
  if [ ! -f $d/info.json ]; then if [ $p = - ]; then nice -n 10 node ../join/say.mjs $W/old.bin $T $d seed=$k voice=$v pros=$W/old-prosody.json; else nice -n 10 node ../join/say.mjs $W/v4.bin $T $d seed=$k voice=$v pros=$p; fi; fi > /dev/null
  nice -n 10 python3 ../speakers/score4.py $d 2>&1 | grep -v -i warn; done; done; echo END
