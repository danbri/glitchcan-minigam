#!/bin/bash
# The queue, one process at a time.
cd $(dirname $0); L=/home/user/wt-diff-dl/r3spk/log
./prep.sh bdl 60 300 > $L/prep-bdl.log 2>&1; ./prep.sh rms 50 220 > $L/prep-rms.log 2>&1; ./prep.sh slt 100 330 > $L/prep-slt.log 2>&1; ./prep.sh clb 100 330 > $L/prep-clb.log 2>&1
