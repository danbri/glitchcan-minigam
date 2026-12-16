#!/bin/bash
# q150.sh jobfile: lines "dir render <knobs.json> <voices>" or "dir <judge>" or "dir mos"; 150 large-set sentences, sequential, nice 10
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a78ba241ed9cba161; P=$R/geckopeach/research/prosody2-20261216/scripts; cd /tmp/claude-0/s/771556418488/scratchpad/stops2
while read d j a b; do
  [ -z "$d" ] && continue
  case $j in
    render) [ -f $d/manifest.json ] || REPO=$R nice -n 10 python3 $P/lrender.py $d $a $b > $d.render.log 2>&1 ;;
    mos) [ -f $d/dnsmos.json ] || nice -n 10 python3 -I $P/mos2.py $R $d > $d.mos.log 2>&1 ;;
    *) nice -n 10 python3 -I $P/judge2.py $R $d $j > $d.$j.log 2>&1 ;;
  esac
  echo "$(date +%H:%M) done $d $j"
done < $1
