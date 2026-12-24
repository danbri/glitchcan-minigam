#!/bin/bash
# The learned ears of the dancer, on CI: lessons, learning, the numbers of the clocks, test. dance-ear.sh <minutes of learning> <seed> <out folder>. SIZE=<cells>
# Seeds 1 to 4: a quarter of the kinds of music is left out (LEAVE) of the lessons and of the tuning, a different one for each seed. Only the lines "LEFT OUT" of the tests count. 5: all kinds; this is the network for use. 6: no network, only new numbers for the plain onsets (control), all kinds.
# First round (24 December, run 51501743280, commit c4619c1a): seeds 1 to 3 all kinds with 32, 48 and 64 cells; 4: 48 cells, four kinds left out of the lessons but not of the tuning; 5: control.
set -eo pipefail; M=$1; S=$2; O=$3; B=./target/release/beat3; N=${N:-4000}; size=${SIZE:-48}; [ "$S" -le 4 ] && export LEAVE=$((S - 1)); [ "$S" = 6 ] && size=0
if [ "$size" != 0 ]; then pip install -q --index-url https://download.pytorch.org/whl/cpu torch numpy 2>&1 | tail -1; $B set lessons.bin $S $N 24 - 4; $B set check.bin 9$S 256 24 - 4; python3 learn-beat.py lessons.bin --test check.bin --out "$O/ear.bin" --minutes "$M" --seed $S --size $size --threads 4; export EARNET="$O/ear.bin"; fi
$B tune ${TUNE:-30} 4 $S > "$O/tune.txt"; tail -2 "$O/tune.txt"; GAINS=$(tail -1 "$O/tune.txt" | sed 's/.*| \[//; s/\]//'); echo "$GAINS" > "$O/gains.txt"
if [ "$size" != 0 ]; then GAINS="$GAINS" $B join "$O/ear.bin" "$O/ears.bin"; export EARNET="$O/ears.bin"; else export GAINS; fi
$B test 16 4 | tee "$O/test.txt"; [ "$size" = 0 ] || $B eighty 4 | tee "$O/eighty.txt"
# The fair opponent on the same kinds: no network, but its own new numbers.
if [ "$S" -le 4 ]; then unset EARNET GAINS; $B tune ${TUNE:-30} 4 $S > "$O/tune-plain.txt"; GAINS=$(tail -1 "$O/tune-plain.txt" | sed 's/.*| \[//; s/\]//'); export GAINS; echo "$GAINS" > "$O/gains-plain.txt"; $B test 16 4 | tee "$O/test-plain.txt"; fi
