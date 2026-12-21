#!/bin/bash
# meas.sh <name> <knobs.json|-> <voice>: render the 150 ARCTIC texts, align, measure a/the/that (awmeas) and the release into a medial "a"/"the" (relmeas); out m-<name>-<voice>.json, r-<name>-<voice>.json. Copy of research/dh-20261221/scripts/meas.sh. Record: docs/geckopeach-dh2-20261221.md
R=/home/user/wt-dh2; F=/tmp/claude-0/s/771556418488/scratchpad/dh2; S=/tmp/claude-0/s/771556418488/scratchpad/dur
n=$1; k=$2; v=$3; ref=$S/bdl; [ $v = man ] || ref=$S/slt
[ "$k" = - ] && k=""
cd $F
VOICE=$v nice -n 10 node $R/geckopeach/research/duration-20261216/scripts/dur-plan.mjs $R $ref e-$n-$v.json $k --wav w-$n-$v > dp-$n-$v.log 2>&1
nice -n 10 python3 -I $R/geckopeach/research/duration-20261216/scripts/align.py e-$n-$v.json w-$n-$v a-$n-$v.json > al-$n-$v.log 2>&1
ex=""; [ $v = man ] || ex="--fmax 5500 --f0 100,400"
nice -n 10 python3 -I $R/geckopeach/research/aweak-20261221/scripts/awmeas.py a-$n-$v.json w-$n-$v m-$n-$v.json $ex > me-$n-$v.log 2>&1
nice -n 10 python3 -I $R/geckopeach/research/dh2-20261221/scripts/relmeas.py a-$n-$v.json w-$n-$v r-$n-$v.json $ex > re-$n-$v.log 2>&1
echo "done $n $v $(date +%H:%M)"
