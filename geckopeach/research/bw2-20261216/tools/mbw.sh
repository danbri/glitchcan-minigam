#!/bin/bash
# mbw.sh VAR [knobs.json TAG] : 80 CMU ARCTIC sentences (bdl/slt texts) rendered man+woman from variant VAR, Burg B1-B3 of stressed vowels (dyn.py)
set -e
B=/tmp/claude-0/s/771556418488/scratchpad/bw2; S=/tmp/claude-0/s/771556418488/scratchpad; T=$(dirname $0)
V=$B/var/$1; O=$B/meas/${3:-$1}; mkdir -p $O
cd $V
VOICE=man nice node geckopeach/tools/errors/vowel-render.mjs $V $S/pros2/bdl $O/m 80 $2 > /dev/null &
VOICE=woman nice node geckopeach/tools/errors/vowel-render.mjs $V $S/pros2/slt $O/w 80 > /dev/null
wait
( nice python3 -I $T/dyn.py 5000 $O/m; nice python3 -I $T/dyn.py 5500 $O/w ) 2>/dev/null | grep B1 > $O/dyn.txt
rm -f $O/m/*.wav $O/w/*.wav
cat $O/dyn.txt
