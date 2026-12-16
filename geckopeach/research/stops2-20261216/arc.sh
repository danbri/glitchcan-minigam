#!/bin/bash
# arc.sh name voice knobs : render 150 ARCTIC texts (VOICE) with knobs, ref.json for stops.py/gon.py
W=/tmp/claude-0/s/771556418488/scratchpad/stops2; R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a78ba241ed9cba161; cd $W
ref=bdl; [ $2 = woman ] && ref=slt
[ -f $1-$2/ref.json ] || { VOICE=$2 nice -n 10 node $R/geckopeach/tools/errors/vowel-render.mjs $R $ref $1-$2 150 $3 > /dev/null 2>&1; cp $1-$2/ann.json $1-$2/ref.json; }
