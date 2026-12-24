#!/bin/bash
# Stage 17 of the dancer (stage 16: commit d2d8c06ee), on CI: lessons of the way of the steps only, then a longer practice. dance-way.sh <minutes> <seed> <out folder>. The plan and the reasons: docs/people-body/dance.md, "Stage 17".
set -eo pipefail; M=$1; S=$2; O=$3; d=../docs/people-body/dance/steps; B=./target/release; T=$d/teacher-wide.txt
from=g3; shove=16; back=4; chest=0.7; vary=0; case $S in 2) vary=1;; 3) vary=2;; 4) vary=1; shove=10;; esac
$B/same3 ../docs/studies/rummage/ana-policy.bin | tee "$O/same.txt"; export LEG=0.877 STRIDE=80 BODY=soft TEACHWAY=1 CHESTWAY=$chest LOOSE=0.1 ROCK=0.05 TOWARD=1 # TOWARD stays on in all tables: it is the new rule of the step program
echo "from $from, pushes up to $shove N s, BACK7=$back, chest and shoulders $chest, VARY=$vary"; [ $shove = 0 ] || export SHOVE=$shove
(sleep $((M * 33 + 600)); for x in pi vf dn; do cp "$O/policy.$x" "$O/half.$x"; done) & # the network at about half of the time
LESSON=$T LEARN=${LEARN:-10} SIT=1 VARY=$vary BOBS=1.15 TALLSEAT=15 BACKS=1.5,1 BACK7=$back STRAIGHT=1 WAY=0.14,0.10,0.5 SONGS=0.5 TWIST=0.35,2 HOLD=0,1 KIND=0.8 GUIDE=0.3,$T CLEAN=8 STILL=16 FALL=300 SKID=2500 CAP=-1.6,-2.4 $B/dance3 "$O/policy" "$M" $((S + 60)) 4 $d/$from
unset SHOVE TEACHWAY CHESTWAY LOOSE ROCK; cargo build --release --example still --example pushes --example spin --example leans --example strides 2>&1 | tail -1
for set in page practice app; do $B/dancefeat3 "$O/policy.pi" 42 4 $set 60 > "$O/table-$set.txt"; $B/examples/strides "$O/policy.pi" 42 4 $set > "$O/strides-$set.txt"; $B/examples/leans "$O/policy.pi" 168 4 $set > "$O/leans-$set.txt"; $B/examples/leans "$O/half.pi" 168 4 $set > "$O/half-leans-$set.txt"; $B/examples/spin "$O/policy.pi" 168 4 $set > "$O/spin-$set.txt"; head -1 "$O/leans-$set.txt"; head -1 "$O/half-leans-$set.txt"; done
PUSH=14 $B/examples/pushes "$O/policy.pi" 252 4 > "$O/pushes.txt"; python3 judge15.py seed-$S="$O" | tee "$O/limits.txt"; PUSH=14 $B/dancefeat3 "$O/policy.pi" 42 4 page 60 > "$O/table-push.txt"; $B/examples/still "$O/policy.pi" - 1 > "$O/still.txt"
