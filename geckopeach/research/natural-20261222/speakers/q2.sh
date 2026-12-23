#!/bin/bash
# After q1.sh: the alignment of the four speakers, one process at a time.
cd $(dirname $0); L=/home/user/wt-diff-dl/r3spk/log
for p in "bdl man" "rms man" "slt woman" "clb woman"; do set -- $p; while ! grep -q "other polarity" $L/prep-$1.log 2> /dev/null; do sleep 5; done; [ -s $L/align-$1.log ] || ./align.sh $1 $2 > $L/align-$1.log 2>&1; done
