#!/bin/bash
# Renders the clips one time by the page's code (join/say.mjs, seed 0) into <work folder>.  render.sh <work folder>
# live2, live3: the files of master (commit in README.md); u0: branch wip/geckopeach-g4-man; new3: branch wip/geckopeach-g4-four;
# z07: z0-a0.7.bin here = export-net.py nets/z0.pkl --bits 8 --habits bank8.json --amount 0.7 (branch g4-man); it needs src/net-voice.js with g4man/habits-net-voice.patch, so all voices speak with that copy of src
set -e; cd "$(dirname "$0")"; W=$1; G=../..; M=origin/wip/geckopeach-g4-man; F=origin/wip/geckopeach-g4-four; mkdir -p $W/page/geckopeach $W/bin
[ -d $W/page/geckopeach/src ] || { cp -r $G/src $G/data $W/page/geckopeach/; git show $M:geckopeach/research/natural-20261222/g4man/habits-net-voice.patch | (cd $W/page && patch -p1); }
cp $G/data/net-man2.bin $W/bin/live2.bin; cp $G/data/net-voices.bin $W/bin/live3.bin; git show $M:geckopeach/data/net-man2.bin > $W/bin/u0.bin; git show $F:geckopeach/data/net-voices.bin > $W/bin/new3.bin; cp z0-a0.7.bin $W/bin/z07.bin
pick() { node -e 'const t=JSON.parse(require("fs").readFileSync("texts.json"));console.log(JSON.stringify(Object.fromEntries(Object.entries(t).filter(([i])=>process.argv[1].split(",").some((p)=>i.startsWith(p))))))' $1 > $W/$2.json; }
pick a live2; pick a,b,s1 u0; pick b z07; pick c live3; pick c,s2 new3
for n in live2 u0 z07 live3 new3; do v=; [ ${n: -1} = 3 ] && v=voice=man; [ -f $W/wav/$n/info.json ] || nice -n 12 node $G/research/natural-20261222/join/say.mjs $W/bin/$n.bin $W/$n.json $W/wav/$n seed=0 src=file://$W/page/geckopeach/src/ $v; done
sha256sum $W/bin/*.bin | sed "s#$W/##"
