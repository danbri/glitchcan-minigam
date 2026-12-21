#!/bin/bash
# fitp.sh <name> <knobs.json|-> <voice>: the planned f0 contour on the CMU ARCTIC texts (accent-20261221 aplan.mjs) and
# its measures (ameas.py plan). Out: $F/m-<name>-<voice>.json. man uses the bdl texts, the other voices the slt texts.
# Record: docs/geckopeach-pitch-20261221.md.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}
F=${F:-/tmp/claude-0/s/771556418488/scratchpad/pitch}; D=${D:-/tmp/claude-0/s/771556418488/scratchpad/dur}
A=$R/geckopeach/research/accent-20261221/scripts
n=$1; k=$2; v=$3; r=bdl; [ $v != man ] && r=slt; [ "$k" = - ] && k=
cd $F && VOICE=$v nice -n 10 node $A/aplan.mjs $R $D/$r p-$n-$v.json $k >/dev/null && python3 -I $A/ameas.py plan p-$n-$v.json m-$n-$v.json >/dev/null
