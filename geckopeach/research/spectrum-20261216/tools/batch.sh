#!/bin/bash
# batch.sh NAME TCSED ARTSED VOISED : make, train, render, utmos
SP=/tmp/claude-0/s/771556418488/scratchpad/sp; W=/home/user/glitchcan-minigam/.claude/worktrees/agent-a9b1a425fd0e5eacf
$SP/bin/mkvar.sh "$1" "$2" "$3" "$4" && $SP/bin/runvar.sh "$1" "$5" && (cd $W && nice -n 10 python3 -I geckopeach/tools/prosody-score.py score $SP/ab --judges utmos22 --conds "$1" >/dev/null 2>&1) && echo done $1
