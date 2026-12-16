#!/bin/bash
# mkvar.sh NAME 'sed tract-core' 'sed articulators' 'sed voices' 'sed planner' -> variant copy; retrain unless NOTRAIN
set -e
W=/home/user/glitchcan-minigam/.claude/worktrees/agent-ac3af1483815f764d
B=/tmp/claude-0/s/771556418488/scratchpad/bw
V=$B/var/$1; rm -rf $V; mkdir -p $V/geckopeach/research/source-20261216
cp -r $W/geckopeach/src $W/geckopeach/data $W/geckopeach/tools $V/geckopeach/
cp $W/geckopeach/research/source-20261216/texts.json $V/geckopeach/research/source-20261216/
cp $W/geckopeach/package.json $V/geckopeach/
[ -n "$2" ] && sed -i "$2" $V/geckopeach/src/tract-core.js
[ -n "$3" ] && sed -i "$3" $V/geckopeach/src/articulators.js
[ -n "$4" ] && sed -i "$4" $V/geckopeach/src/voices.js
[ -n "$5" ] && sed -i "$5" $V/geckopeach/src/planner.js
cd $V
if [ -z "$NOTRAIN" ]; then nice node geckopeach/tools/train-vowels.mjs > $V/train.log 2>&1; fi
echo made $1
