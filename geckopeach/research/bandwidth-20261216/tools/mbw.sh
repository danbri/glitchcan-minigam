#!/bin/bash
# mbw.sh NAME [knobs.json] [TAG]: 80 ARCTIC renders man+woman from variant NAME, Burg bandwidths (dyn.py), formant paths (vmove.py)
set -e
B=/tmp/claude-0/s/771556418488/scratchpad/bw; S=/tmp/claude-0/s/771556418488/scratchpad; W=/home/user/glitchcan-minigam/.claude/worktrees/agent-ac3af1483815f764d
V=$B/var/$1; T=${3:-$1}; O=$B/meas/$T; mkdir -p $O
cd $V
VOICE=man nice node geckopeach/tools/errors/vowel-render.mjs $V $S/vr/bdl $O/m 80 $2 > /dev/null &
VOICE=woman nice node geckopeach/tools/errors/vowel-render.mjs $V $S/vr/slt $O/w 80 $2 > /dev/null
wait
cd $W
FMAX=5000 nice python3 -I geckopeach/tools/errors/vowel-formants.py measure $O/m > /dev/null 2>&1
FMAX=5500 nice python3 -I geckopeach/tools/errors/vowel-formants.py measure $O/w > /dev/null 2>&1
( nice python3 -I $B/bin/dyn.py 5000 $O/m; nice python3 -I $B/bin/dyn.py 5500 $O/w ) 2>/dev/null | grep B1 > $O/dyn.txt
( python3 -I $B/bin/vmove.py $S/vr/bdl $O/m; python3 -I $B/bin/vmove.py $S/vr/slt $O/w ) > $O/vmove.txt 2>&1
rm -f $O/m/*.wav $O/w/*.wav
cat $O/dyn.txt
