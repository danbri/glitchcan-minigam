#!/bin/bash
# run.sh <shard>
cd /tmp/claude-0/s/771556418488/scratchpad/adv/m/geckopeach; export LOSS_WORK=/tmp/claude-0/s/771556418488/scratchpad/adv/lw
A="python3 research/geometry-20261221/loss/adv.py run $1 2 40"
nice -n 10 $A 7,8 old,old168,live,live168,gc,gc168 && nice -n 10 $A 9 old,old168,live,live168,gc,gc168 && echo ALLDONE
