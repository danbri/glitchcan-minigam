#!/bin/bash
# eval.sh <name> <net.pkl> <renders "0 1"> [texts.json] [out dir]: the four speakers of one network from text by the page's code (8 bit, live timing; women dips 0) -> <out dir>/<name>-<speaker>-s<render>, scores of ../speakers/score4.py
cd $(dirname $0); W=/home/user/wt-diff-dl/g4four; T=${4:-/home/user/wt-diff-dl/signal/vm.json}; O=${5:-$W/vm}; N="nice -n 10"; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; mkdir -p $W/bin $O
[ -f $W/four.json ] || (cd ../speakers; python3 persons.py nets/m3.pkl $W/four.json > /dev/null; python3 -c "
import json; j=json.load(open('$W/four.json')); [j[k].update(dips=0) for k in ('slt','clb')]; json.dump(j, open('$W/four.json','w'))")
[ -f $W/bin/$1.bin ] || $N python3 ../../../tools/export-net.py $2 $W/bin/$1.bin --bits 8 --voices $W/four.json > /dev/null
for v in bdl rms slt clb; do for k in $3; do [ -f $O/$1-$v-s$k/info.json ] || $N node ../join/say.mjs $W/bin/$1.bin $T $O/$1-$v-s$k seed=$k voice=$v > /dev/null; done; done
$N python3 ../speakers/score4.py $(for v in bdl rms slt clb; do for k in $3; do echo $O/$1-$v-s$k; done; done) 2>&1 | grep -v -i warn
