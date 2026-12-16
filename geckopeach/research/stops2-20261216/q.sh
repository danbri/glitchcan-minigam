#!/bin/bash
# q.sh jobfile : each line "dir judge [voices]" (judge = whisper-small|parakeet-tdt|moonshine-base|hubert-large|mos|render:<knobs.json>);
# one process at a time, nice 10. Dirs live in the scratchpad (S). Lines added to the job file while it runs are picked up.
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a78ba241ed9cba161
S=${S:-/tmp/claude-0/s/771556418488/scratchpad/coda}
cd $S
n=1
while true; do
  line=$(sed -n "${n}p" "$1"); while [ -z "$line" ]; do sleep 20; line=$(sed -n "${n}p" "$1"); done; [ "$line" = STOP ] && break
  n=$((n+1)); set -- "$1" $line; d=$2; j=$3; v=${4:-man,woman}
  case $j in
    render:*) [ -f $d/manifest.json ] || VOICES=$v python3 $R/geckopeach/tools/errors/render.py $R $d ${j#render:} > $d.render.log 2>&1 ;;
    mos) [ -f $d/mos.json ] || nice -n 10 python3 -I $R/geckopeach/research/consonants-20261216/mos.py $R $d ;;
    *) [ -f $d/hyp-$j.json ] || nice -n 10 python3 -I $R/geckopeach/tools/errors/judge.py $R $d $j > $d.$j.log 2>&1 ;;
  esac
  echo "$(date +%H:%M) done $d $j"
  set -- "$1"
done
