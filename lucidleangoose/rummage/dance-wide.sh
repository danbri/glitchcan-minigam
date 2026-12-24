#!/bin/bash
# Stage 15 of the dancer, on CI: wider steps, less backward lean, a tall style with hanging arms. dance-wide.sh <minutes> <seed> <out folder>. The plan and the reasons: docs/people-body/dance.md, "Stage 15".
set -eo pipefail; M=$1; S=$2; O=$3; d=../docs/people-body/dance/steps; B=./target/release
from=e2; back=3; guide=0.3; part=0.5; case $S in 1) back=1.5;; 3) guide=0.6;; 4) part=0.8;; 5) from=e1;; 6) back=6;; esac
$B/same3 ../docs/studies/rummage/ana-policy.bin | tee "$O/same.txt"; cp $d/teacher-wide.txt "$O/"; export LEG=0.877 STRIDE=80 BODY=soft
echo "from $from, BACK7=$back, guide $guide, share of the step points for the way $part"
SIT=1 TALLSEAT=15 BACKS=1.5,1 BACK7=$back STRAIGHT=1 WAY=0.14,0.10,$part SONGS=0.5 TWIST=0.35,2 HOLD=0,1 KIND=0.8 GUIDE=$guide,$d/teacher-wide.txt CLEAN=8 STILL=16 FALL=300 SKID=2500 CAP=-1.6,-2.4 $B/dance3 "$O/policy" "$M" $((S + 40)) 4 $d/$from
cargo build --release --example still --example spin --example leans --example strides 2>&1 | tail -1
for set in page practice app; do $B/dancefeat3 "$O/policy.pi" 42 4 $set 60 > "$O/table-$set.txt"; $B/examples/strides "$O/policy.pi" 42 4 $set > "$O/strides-$set.txt"; $B/examples/leans "$O/policy.pi" 168 4 $set > "$O/leans-$set.txt"; $B/examples/spin "$O/policy.pi" 168 4 $set > "$O/spin-$set.txt"; head -1 "$O/leans-$set.txt"; head -1 "$O/spin-$set.txt"; grep -E "falls|^  (all|low groove|step touch|chest and shoulders|tall and easy) |from the" "$O/strides-$set.txt"; done
PUSH=14 $B/dancefeat3 "$O/policy.pi" 42 4 page 60 > "$O/table-push.txt"; $B/examples/still "$O/policy.pi" - 1 | tee "$O/still.txt"
