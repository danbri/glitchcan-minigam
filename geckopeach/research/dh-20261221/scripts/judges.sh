#!/bin/bash
# judges.sh <run dir> [judges]: four judges, clean + tel, in turn
R=/home/user/wt-dh; o=$1; js=${2:-parakeet-tdt,moonshine-base,hubert-large,whisper-small}
for j in ${js//,/ }; do [ -f $o/hyp-$j.json ] || nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/judge2.py $R $o $j; done
echo "$(date +%H:%M) judged $o"
