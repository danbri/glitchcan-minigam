#!/bin/bash
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a3d40f7f4d2162632
cd /tmp/claude-0/s/771556418488/scratchpad/cons
VOICES=boy,girl python3 $R/geckopeach/tools/errors/render.py $R bgbase old.json > /dev/null 2>&1
VOICES=boy,girl python3 $R/geckopeach/tools/errors/render.py $R bgF > /dev/null 2>&1
( nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R bgbase whisper-small; nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R bgF whisper-small ) > bgw.log 2>&1 &
( nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R bgbase parakeet-tdt; nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R bgF parakeet-tdt ) > bgp.log 2>&1 &
wait; touch bg.done
