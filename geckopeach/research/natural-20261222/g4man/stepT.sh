#!/bin/bash
# T20 one time: the chosen network, h1, the live man 2 and man 3 of the live page, four renders of each, then ear
cd $(dirname $0); W=/home/user/wt-diff-dl/g4man; X=/home/user/wt-diff-dl/signal/t20.json; N="nice -n 10"; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; mkdir -p $W/t20
for k in 0 1 2 3; do for n in u0 h1 live; do $N node ../join/say.mjs $W/bin/$n.bin $X $W/t20/$n-s$k seed=$k; done; $N node ../join/say.mjs ../../../data/net-voices.bin $X $W/t20/man3-s$k seed=$k voice=man; done
$N python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets $W/t20 2>/dev/null | grep -- -s; F=$(for n in u0 h1 live man3; do echo $W/t20/$n-s0; done)
$N python3 ../join/words.py $X $F 2>/dev/null | grep wrong; echo DONET
