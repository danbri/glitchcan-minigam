#!/bin/bash
cd /tmp/claude-0/s/771556418488/scratchpad/adv/m/geckopeach; export LOSS_WORK=/tmp/claude-0/s/771556418488/scratchpad/adv/lw
A="nice -n 10 python3 research/geometry-20261221/loss/adv.py run"
V=old,old168,live,live168,gc,gc168
$A 1 2 40 7,8 $V && $A 0 2 40 9 $V && $A 1 2 40 9 $V && echo ALLDONE
