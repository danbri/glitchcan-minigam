#!/bin/bash
# hv.sh name voices 'json' : render 50 Harvard sentences
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a0c5de9e54e8012ba; cd /tmp/claude-0/s/771556418488/scratchpad/w16
n=$1; echo "$3" > $n.json
[ -f $n/manifest.json ] || VOICES=$2 python3 $R/geckopeach/tools/errors/render.py $R $n $n.json > $n.render.log 2>&1
