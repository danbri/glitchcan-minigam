#!/bin/bash
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a1223622dd1abd32b
cd /tmp/claude-0/s/771556418488/scratchpad/weak
while read d j; do
  [ -z "$d" ] && continue
  if [ $j = mos ]; then [ -f $d/mos.json ] || nice -n 10 python3 -I $R/geckopeach/research/consonants-20261216/mos.py $R $d
  else [ -f $d/hyp-$j.json ] || nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R $d $j; fi
  echo "$(date +%H:%M) done $d $j"
done < $1
