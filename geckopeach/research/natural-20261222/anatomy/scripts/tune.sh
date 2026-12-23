#!/bin/bash
# tune.sh <work> <n> tag='<options>' ...: render n sentences for each setting with the phone times of <work>/a1, then quick.py
H=$(cd "$(dirname "$0")" && pwd); W=$1; N=$2; shift 2; L=()
for a in "$@"; do t=${a%%=*}; D=$W/t-$t; mkdir -p $D; python3 -I -c "
import json;r=json.load(open('$W/a1/ref.json'))[:$N];i={x['id'] for x in r};json.dump(r,open('$D/ref.json','w'));json.dump([x for x in json.load(open('$W/a1/list.json')) if x['id'] in i],open('$D/list.json','w'))"
rm -f $D/quick.json; nice -n 10 node $H/render.mjs set $D/list.json $D "${a#*=}" >/dev/null && python3 -I $H/../../../men-20261222/scripts/prep.py engine $D $D/list.json; L+=($D); done
nice -n 10 python3 -I $H/quick.py ${L[@]}
