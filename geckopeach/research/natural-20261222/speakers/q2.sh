#!/bin/bash
# The queue, one process at a time: for each speaker prep.sh, then align.sh. A step with a finished log is not done again.
cd $(dirname $0); L=/home/user/wt-diff-dl/r3spk/log
for p in "bdl man 60 300" "rms man 50 220" "slt woman 100 330" "clb woman 100 330"; do set -- $p
  if pgrep -f "prep.sh $1" > /dev/null; then while ! grep -q "other polarity" $L/prep-$1.log; do sleep 3; pgrep -f "prep.sh $1" > /dev/null || break; done; fi
  grep -q "other polarity" $L/prep-$1.log 2> /dev/null || ./prep.sh $1 $3 $4 > $L/prep-$1.log 2>&1
  grep -q "phones on the shortest" $L/align-$1.log 2> /dev/null || ./align.sh $1 $2 > $L/align-$1.log 2>&1
done
