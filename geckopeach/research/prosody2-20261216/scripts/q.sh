#!/bin/bash
# q.sh jobfile : each line "dir judge [conds]" (judge = whisper-small|parakeet-tdt|moonshine-base|hubert-large|mos); sequential, nice 10
R=${REPO:-/home/user/glitchcan-minigam/.claude/worktrees/agent-ae42fdd1517310682}
P=$R/geckopeach/research/prosody2-20261216/scripts
cd /tmp/claude-0/s/771556418488/scratchpad/pros2
while read d j c; do
  [ -z "$d" ] && continue
  if [ $j = mos ]; then [ -f $d/dnsmos.json ] || nice -n 10 python3 -I $P/mos2.py $R $d
  else nice -n 10 python3 -I $P/judge2.py $R $d $j ${c:-clean,tel}; fi
  echo "$(date +%H:%M) done $d $j"
done < $1
