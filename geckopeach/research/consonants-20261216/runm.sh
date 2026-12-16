#!/bin/bash
# run.sh <name> [knobs.json] : render 50 Harvard man+woman, 4 judges (2 at a time), utmos, classes
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a3d40f7f4d2162632
cd /tmp/claude-0/s/771556418488/scratchpad/cons
n=$1; k=$2
[ -f $n/woman-49.wav ] || VOICES=man python3 $R/geckopeach/tools/errors/render.py $R $n $k > $n.render.log 2>&1
( [ -f $n/hyp-whisper-small.json ] || nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R $n whisper-small > $n.jw.log 2>&1
  [ -f $n/hyp-hubert-large.json ] || nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R $n hubert-large > $n.jh.log 2>&1 ) &
( [ -f $n/hyp-parakeet-tdt.json ] || nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R $n parakeet-tdt > $n.jp.log 2>&1
  [ -f $n/hyp-moonshine-base.json ] || nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R $n moonshine-base > $n.jm.log 2>&1
  [ -f $n/mos.json ] || nice -n 10 python3 -I mos.py $R $n > $n.mos.log 2>&1 ) &
wait
python3 -I $R/geckopeach/tools/errors/classes.py $R $n > $n.classes.txt 2>&1
touch $n.judged
