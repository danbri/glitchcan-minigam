#!/bin/bash
# The learned ears of the dancer, on CI: lessons, learning, the numbers of the clocks, test. dance-ear.sh <minutes of learning> <seed> <out folder>. SIZE=<cells>
# Each seed does two parts, one after the other. Seed 1: parts 0 and 1. Seed 2: parts 2 and 3. In each part another quarter of the kinds of music is left out (LEAVE) of the lessons and of the tuning; only the lines "LEFT OUT" of the tests count.
# Minutes that end in 1 (for example 71): all kinds, another network for each seed; these are for use. The opponent in each part: no network, its own new numbers, the same kinds left out.
# Third round: lessons with grooves made by chance (groove.rs); the quarter after the left-out one is not in the lessons either, it is for the tuning.
# First round (24 December, run 51501743280, commit c4619c1a): docs/people-body/dance.md
set -eo pipefail; M=$1; S=$2; O=$3; B=./target/release/beat3; N=${N:-6000}; size=${SIZE:-64}; T=${TUNE:-20}; pip install -q --index-url https://download.pytorch.org/whl/cpu torch numpy 2>&1 | tail -1
if (( M % 10 == 1 )); then list=all; elif [ "$S" = 1 ]; then list="0 1"; else list="2 3"; fi; for p in $list; do o="$O/part-$p"; mkdir -p "$o"; unset LEAVE EARNET GAINS; [ $p = all ] || export LEAVE=$p; echo "=== part $p"
  $B tune $T 4 $S > "$o/tune-plain.txt"; GAINS=$(tail -1 "$o/tune-plain.txt" | sed 's/.*| \[//; s/\]//'); export GAINS; echo "$GAINS" > "$o/gains-plain.txt"; $B test 16 4 > "$o/test-plain.txt"; $B eighty 4 > "$o/eighty-plain.txt"; unset GAINS
  n=$p; [ $p = all ] && n=9; $B set lessons.bin 7$S$n $N 24 - 4; $B set check.bin 9$S 256 24 - 4; python3 learn-beat.py lessons.bin --test check.bin --out "$o/ear.bin" --minutes "$M" --seed $S --size $size --threads 4 > "$o/learn.txt"; awk 'NR%10==2' "$o/learn.txt"
  export EARNET="$o/ear.bin"; $B tune $T 4 $S > "$o/tune.txt"; G=$(tail -1 "$o/tune.txt" | sed 's/.*| \[//; s/\]//'); echo "$G" > "$o/gains.txt"; GAINS="$G" $B join "$o/ear.bin" "$o/ears.bin"; export EARNET="$o/ears.bin"; $B test 16 4 > "$o/test.txt"; $B eighty 4 > "$o/eighty.txt"
  for f in test-plain test; do echo "== part $p, $f"; grep -E "LEFT|^band|^songs|^grooves" "$o/$f.txt" | cut -c1-125; done; cat "$o/eighty-plain.txt" "$o/eighty.txt"; done
