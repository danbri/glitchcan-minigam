#!/bin/bash
# render.sh <texts.json> <out dir> <seeds "0 1"> <name=bin[:voice]> ...   the page's code of this checkout (master), 8 bits
cd $(dirname $0)/../join; t=$1; o=$2; k=$3; shift 3; mkdir -p $o
for s in $k; do for a in $@; do n=${a%%=*}; b=${a#*=}; v=${b#*:}; [ "$v" = "$b" ] && v= || v="voice=$v"; b=${b%%:*}; [ -f $o/$n-s$s/info.json ] || nice -n 10 node say.mjs /home/user/wt-diff-dl/g4chk/bin/$b.bin $t $o/$n-s$s seed=$s $v > /dev/null || echo ERROR $n $s; done; done; echo RENDERED
