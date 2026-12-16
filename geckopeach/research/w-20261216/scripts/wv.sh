#!/bin/bash
# wv.sh name voice 'json' : render ARCTIC texts (150) and measure /w l/
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a0c5de9e54e8012ba; S=/tmp/claude-0/s/771556418488/scratchpad
cd $S/w16; n=$1; v=$2; echo "$3" > $n.json
ref=$S/vr/bdl; fm=5000; [ $v = woman ] && ref=$S/vr/slt && fm=5500
[ -f $n/ann.json ] || VOICE=$v nice -n 5 node $R/geckopeach/tools/errors/vowel-render.mjs $R $ref $n 150 $n.json > $n.log 2>&1
[ -f $n/wl.json ] || FMAX=$fm nice python3 -I $R/geckopeach/research/w-20261216/wl.py measure $n >> $n.log 2>&1
