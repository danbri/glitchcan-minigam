#!/bin/bash
# Comparison of ways to practise, on CI: the present noise, connected noise, the mirror, both. dance-natural.sh <minutes> <number> <out folder>. The last digit k of the minutes chooses the block: job number N = 2 (k - 1) + number, 1 to 16; four jobs in a row have the same seed.
# The question, the limits (written before the run) and the result: docs/people-body/dance.md, "Noise and mirror".
set -eo pipefail; M=$1; O=$3; N=$((2 * (M % 10 - 1) + $2)); S=$(((N - 1) / 4 + 1)); W=$(((N - 1) % 4)); M=$((M / 10 * 10)); d=../docs/people-body/dance/steps; B=./target/release
case $W in 1) export JOIN=0.8,5;; 2) export MIRROR=1;; 3) export JOIN=0.8,5 MIRROR=1;; esac; name=$(echo present noise mirror both | cut -d' ' -f$((W + 1))); echo "$name seed $S, $M minutes" | tee "$O/which.txt"
$B/same3 ../docs/studies/rummage/ana-policy.bin | tee "$O/same.txt"; export LEG=0.877 STRIDE=80 BODY=soft TOWARD=1 TWIST=0.35,2
TEACHWAY=1 CHESTWAY=0.7 LOOSE=0.1 SHOVE=8 SIT=1 TALLSEAT=15 BACKS=1.5,1 BACK7=4 STRAIGHT=1 WAY=0.14,0.10,0.5 SONGS=0.5 HOLD=0,1 KIND=0.8 GUIDE=0.3,$d/teacher-wide.txt CLEAN=8 STILL=16 FALL=300 SKID=2500 CAP=-1.6,-2.4 $B/dance3 "$O/policy" "$M" $((S + 70)) 4 $d/g3
unset JOIN MIRROR; cargo build --release --example natural --example strides --example leans 2>&1 | tail -1
for set in page practice app; do $B/examples/natural "$O/policy.pi" 504 4 $set | tee "$O/natural-$set.txt"; $B/examples/strides "$O/policy.pi" 42 4 $set > "$O/strides-$set.txt"; $B/examples/leans "$O/policy.pi" 168 4 $set > "$O/leans-$set.txt"; done; PUSH=14 $B/examples/natural "$O/policy.pi" 504 4 page | tee "$O/natural-push.txt"
