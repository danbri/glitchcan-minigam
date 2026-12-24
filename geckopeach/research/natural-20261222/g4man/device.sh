#!/bin/bash
# Device test of the check on texts S (README.md C3)
cd $(dirname $0); W=/home/user/wt-diff-dl/g4man; S=$W/sig/geckopeach/research/natural-20261222/sigchk; N="nice -n 10"; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; until grep -q TESTED $W/tests.log; do sleep 5; done
[ -f $W/bin/k8.bin ] || $N python3 ../../../tools/export-net.py /home/user/wt-diff-dl/signal/k8.pkl $W/bin/k8.bin | cut -c1-90
A=""; for n in u0 u1 h1 live k8; do $N node ../join/say.mjs $W/bin/$n.bin $S/texts-s.json $W/s/$n seed=0; A="$A $n=$W/s/$n"; done
$N python3 $S/device.py $W/dev $A; $N python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py --sets $W/dev 2>/dev/null | grep n=; $N python3 $S/dns.py $W/dev/* 2>/dev/null; echo DONED
