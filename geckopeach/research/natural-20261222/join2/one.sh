#!/bin/bash
# one.sh <name> <net.bin> [options]: all of a voice on V + M: sound (4 seeds), ear, words of seed 0, variation; then the sounds of the seeds 1 to 3 are deleted
cd $(dirname $0); J=/home/user/wt-diff-dl/join2; n=$1; b=$2; shift 2; export OMP_NUM_THREADS=1
./say4.sh $n $b $J/vm.json "$@"; ./ear4.sh $n; nice -n 10 python3 ../join/words.py $J/vm.json $J/e/$n/s0 2>/dev/null | head -1 > $J/e/$n.words; nice -n 10 python3 var4.py $n | tail -1 > $J/e/$n.var; nice -n 10 python3 steady4.py $n > $J/e/$n.steady; rm -f $J/e/$n/s[123]/*.wav; date -u +%T
