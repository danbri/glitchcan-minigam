#!/bin/bash
# eval6.sh <name> <net.pkl> [more arguments of export-net.py]: from text by the page's code (8 bit), V + M, seeds 0 to 3 -> g4man/vm/<name>-s<seed>; ear scores of all folders in vm
# HAB = values for say.mjs. The sounds stay until the end of the work; the scores go to scores-vm.json (signal/collect.py)
cd $(dirname $0); W=/home/user/wt-diff-dl/g4man; T=${T:-vm}; X=${X:-/home/user/wt-diff-dl/signal/$T.json}; export TF_CPP_MIN_LOG_LEVEL=2; N="nice -n 10"; n=$1; p=$2; shift 2; mkdir -p $W/bin $W/$T
$N python3 ../../../tools/export-net.py $p $W/bin/$n.bin --bits 8 $* | cut -c1-120
for k in ${SEEDS:-0 1 2 3}; do [ -f $W/$T/$n-s$k/info.json ] || $N node ../join/say.mjs $W/bin/$n.bin $X $W/$T/$n-s$k seed=$k; done
[ -n "$NOSCORE" ] || $N python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets $W/$T 2>/dev/null | grep "$n-s"
