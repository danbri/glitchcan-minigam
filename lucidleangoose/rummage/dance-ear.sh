#!/bin/bash
# The learned ears of the dancer, on CI: lessons, learning, the numbers of the clocks, test. dance-ear.sh <minutes of learning> <seed> <out folder>
# Seeds 1 to 3: networks with 32, 48 and 64 cells. 4: 48 cells, but two kinds of band and two kinds of song are not in the lessons. 5: no network, only new numbers for the plain onsets (control). 6: as 2, other lessons.
set -eo pipefail; M=$1; S=$2; O=$3; B=./target/release/beat3; N=${N:-4000}; size=(32 48 64 48 0 48); size=${size[$((S - 1))]}; what=all; [ "$S" = 4 ] && what=part
if [ "$size" != 0 ]; then pip install -q --index-url https://download.pytorch.org/whl/cpu torch numpy 2>&1 | tail -1; $B set lessons.bin $S $N 24 $what 4; $B set check.bin 9$S 256 24 all 4; python3 learn-beat.py lessons.bin --test check.bin --out "$O/ear.bin" --minutes "$M" --seed $S --size $size --threads 4; export EARNET="$O/ear.bin"; fi
$B eighty 4 | tee "$O/eighty-first.txt"
$B tune ${TUNE:-30} 4 $S > "$O/tune.txt"; tail -2 "$O/tune.txt"; GAINS=$(tail -1 "$O/tune.txt" | sed 's/.*| \[//; s/\]//'); echo "$GAINS" > "$O/gains.txt"; echo "== first numbers"; $B test 12 4 | tee "$O/test-first.txt"; echo "== tuned numbers"; GAINS="$GAINS" $B test 12 4 | tee "$O/test.txt"
if [ "$size" != 0 ]; then GAINS="$GAINS" $B join "$O/ear.bin" "$O/ears.bin"; EARNET="$O/ears.bin" $B eighty 4 | tee "$O/eighty.txt"; fi
