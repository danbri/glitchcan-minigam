#!/bin/bash
# mrun.sh "name:voice:knobfile ..." : ARCTIC renders (arc.sh) then rel.py measures, one at a time (nice 10)
D=$(dirname $(readlink -f $0)); S=/tmp/claude-0/s/771556418488/scratchpad/rel
for job in "$@"; do IFS=: read n v k <<< "$job"; $D/arc.sh $n $v $D/knobs/$k; (cd $S && nice -n 10 python3 -I $D/rel.py table $n-$v > /dev/null 2>&1); echo "$(date +%H:%M) mdone $n-$v"; done
