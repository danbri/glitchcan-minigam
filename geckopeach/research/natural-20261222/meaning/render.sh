#!/bin/bash
# render.sh <texts.json> <out folder> "<seeds>"    man 3 at rate 1.3 and pitch 0.8: <out>/today-s<k> (data/prosody-man.json), <out>/new-s<k> (data/prosody-man3.json)
cd "$(dirname "$0")/../join"; D=../../../data; mkdir -p "$2"
for k in $3; do for n in today:prosody-man new:prosody-man3; do o="$2/${n%%:*}-s$k"; [ -f "$o/info.json" ] || nice -n 10 node say.mjs $D/net-man3.bin "$1" "$o" voice=man seed=$k rate=1.3 pitch=0.8 pros=$D/${n#*:}.json || echo ERROR $n $k; done; done; echo RENDERED
