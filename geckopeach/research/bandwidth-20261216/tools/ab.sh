#!/bin/bash
# ab.sh NAME [knobs] [COND]: Harvard 30 renders from variant NAME into ab/COND, then UTMOS22
set -e
B=/tmp/claude-0/s/771556418488/scratchpad/bw; W=/home/user/glitchcan-minigam/.claude/worktrees/agent-ac3af1483815f764d
V=$B/var/$1; C=${3:-$1}
cd $V && nice node geckopeach/tools/source-ab.mjs $B/ab $C "${2:-}" > /dev/null
cd $W && nice -n 10 python3 -I geckopeach/tools/prosody-score.py score $B/ab --judges utmos22 --conds $C > /dev/null 2>&1
echo scored $C
