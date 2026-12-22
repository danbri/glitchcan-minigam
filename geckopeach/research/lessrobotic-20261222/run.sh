#!/bin/bash
# Renders 30 ARCTIC prompts with every setting, measures them, then two judges and UTMOS22. One process at a time.   run.sh <work dir> <items.json>
H=$(cd "$(dirname "$0")" && pwd); W=$1; I=$2; export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
for n in A A2 E B C D; do nice -n 5 node $H/scripts/render.mjs $I $W/$n $H/settings.json $n; nice -n 5 python3 -I $H/scripts/meas.py $W $H/measures.json $n | grep -v "differ\|^/tmp"; done
for j in utmos22 parakeet-tdt moonshine-base; do nice -n 5 python3 $H/scripts/judge.py $j $H/judges.jsonl $W/A $W/A2 $W/E; done
echo ALL DONE
