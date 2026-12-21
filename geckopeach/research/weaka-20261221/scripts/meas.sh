#!/bin/bash
# meas.sh <name> <knobs.json|-> <voice>: render the ARCTIC prompts with a medial "a" ($F/ref/bdl for the man, slt for the
# others; cref-a.py), align (duration-20261216 align.py), measure the release into a medial "a"/"the" (relmeas.py);
# out r-<name>-<voice>.json. Copy of research/dh2-20261221/scripts/meas.sh. Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md
R=${REPO:-/home/user/wt-weaka}; F=${F:-/tmp/claude-0/s/771556418488/scratchpad/wk}
n=$1; k=$2; v=$3; ref=$F/ref/bdl; [ $v = man ] || ref=$F/ref/slt
[ "$k" = - ] && k=""
cd $F
VOICE=$v nice -n 10 node $R/geckopeach/research/duration-20261216/scripts/dur-plan.mjs $R $ref e-$n-$v.json $k --wav w-$n-$v > dp-$n-$v.log 2>&1
nice -n 10 python3 -I $R/geckopeach/research/duration-20261216/scripts/align.py e-$n-$v.json w-$n-$v a-$n-$v.json > al-$n-$v.log 2>&1
ex=""; [ $v = man ] || ex="--fmax 5500 --f0 100,400"
nice -n 10 python3 -I $R/geckopeach/research/weaka-20261221/scripts/relmeas.py a-$n-$v.json w-$n-$v r-$n-$v.json $ex > re-$n-$v.log 2>&1
echo "done $n $v $(date +%H:%M)"
