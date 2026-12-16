#!/bin/bash
# runvar.sh NAME [knobs-json for source-ab]: ARCTIC renders (80, man+woman), Harvard 30 (sp/ab/NAME), LTAS + dyn
set -e
SP=/tmp/claude-0/s/771556418488/scratchpad/sp; SC=$SP/..
V=$SP/var/$1; cd $V
KN=${2:-}
VOICE=man nice node geckopeach/tools/errors/vowel-render.mjs $V $SC/vr/bdl $V/m 80 > /dev/null &
VOICE=woman nice node geckopeach/tools/errors/vowel-render.mjs $V $SC/vr/slt $V/w 80 > /dev/null &
nice node geckopeach/tools/source-ab.mjs $SP/ab $1 "$KN" > /dev/null
wait
nice python3 -I $SP/bin/spec.py $SC/vr/bdl $V/m $SC/vr/slt $V/w > $V/spec.txt
cat $V/spec.txt
