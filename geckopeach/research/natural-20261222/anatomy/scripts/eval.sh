#!/bin/bash
# eval.sh <work dir> <slice, for example 24:74> <tag> '<fold options>|lf' [seed]: 100 ARCTIC prompts of research/men-20261222, aligned and measured with its code
H=$(cd "$(dirname "$0")" && pwd); M=$H/../../../men-20261222; D=$1/$3; mkdir -p $D
python3 -I -c "import json,sys;json.dump(json.load(open('$M/sentences.json'))[$2],open('$D/list.json','w'))"
nice -n 10 node $H/render.mjs set $D/list.json $D "$4" ${5:-1} && nice -n 10 python3 -I $M/scripts/prep.py engine $D $D/list.json && nice -n 10 python3 -I $M/scripts/prep.py align $D && nice -n 10 python3 -I $M/scripts/compare.py --dir $D --json $D/cmp.json --top 5 | head -4
