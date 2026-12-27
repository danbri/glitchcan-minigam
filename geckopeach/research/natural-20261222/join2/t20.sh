#!/bin/bash
# T20 one time, after the choice (README.md section 5)
J=/home/user/wt-diff-dl/join2; cd $(dirname $0); T=/home/user/wt-diff-dl/vary/t20.json; B=pros=$J/pB.json; S='set={"spread":[0,0.6,0],"dips":1}'; export OMP_NUM_THREADS=1
until grep -q ALL $J/queue3.log; do sleep 3; done
OLD=1 ./say4.sh T-P $J/bin/y574.bin $T; OLD=1 ./say4.sh T-K $J/bin/k8.bin $T; ./say4.sh T-X $J/bin/J1.bin $T $B "$S"; ./say4.sh T-Xs $J/bin/J1.bin $T $B "$S" shuffle=1; OLD=1 ./say4.sh T-J0p $J/bin/J0.bin $T
./ear4.sh T-P T-K T-X T-Xs T-J0p; nice -n 10 python3 ../join/words.py $T $J/e/T-{P,K,X,Xs,J0p}/s0 > $J/t20-words.txt 2>/dev/null; echo WORDS $(date -u +%T)
for d in T-X/s0 T-P/s0 T-K/s0 T-Xs/s0 T-J0p/s0 T-X/s1 T-X/s2 T-X/s3; do nice -n 10 python3 ../../controller-20261223/measure2/score2.py $J/e/$d --json $J/e/$d/gate.json > $J/e/$d/gate.txt 2>/dev/null; echo $d $(tail -1 $J/e/$d/gate.txt); done; echo T20DONE
