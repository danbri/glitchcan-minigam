#!/bin/bash
# bboy.sh : boy bisection renders + whisper clean, parakeet clean,tel
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a0c5de9e54e8012ba
cd /tmp/claude-0/s/771556418488/scratchpad/w16
echo '{}' > bA.json
echo '{"CONS_KNOBS.srcFront":0}' > bS0.json
echo '{"CONS_KNOBS.vBurst":1}' > bV1.json
echo '{"CONS_KNOBS.srcFront":0,"CONS_KNOBS.vBurst":1}' > bOld.json
for n in bA bS0 bV1 bOld; do [ -f $n/boy-49.wav ] || VOICES=boy python3 $R/geckopeach/tools/errors/render.py $R $n $n.json > $n.render.log 2>&1; done
( for n in bA bOld bS0 bV1; do [ -f $n/hyp-whisper-small.json ] || nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R $n whisper-small clean,tel; done ) > bw.log 2>&1 &
( for n in bA bOld bS0 bV1; do [ -f $n/hyp-parakeet-tdt.json ] || nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R $n parakeet-tdt; done ) > bp.log 2>&1 &
wait; touch bboy.done
