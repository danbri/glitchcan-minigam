#!/bin/bash
# score.sh <folder of folders>: the four parts (reference without bdl) for each sub-folder, any sentences.   T20 with the gate: gate/score.py <folder>
nice -n 10 python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets "$@" 2>/dev/null
