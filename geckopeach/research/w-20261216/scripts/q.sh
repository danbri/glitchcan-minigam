#!/bin/bash
# q.sh jobfile : each line "dir judge" (judge = whisper-small|parakeet-tdt|moonshine-base|hubert-large|mos); sequential
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a0c5de9e54e8012ba
cd /tmp/claude-0/s/771556418488/scratchpad/w16
while read d j; do
  [ -z "$d" ] && continue
  if [ $j = mos ]; then [ -f $d/mos.json ] || nice -n 10 python3 -I $R/geckopeach/research/consonants-20261216/mos.py $R $d
  else [ -f $d/hyp-$j.json ] || nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R $d $j; fi
  echo "$(date +%H:%M) done $d $j"
done < $1
