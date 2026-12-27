#!/bin/bash
# rule B7 and rule A: all measures of g0, g1 (control), u0, u1 (learned with habits, usual values), h1 and the live voice
cd $(dirname $0); W=/home/user/wt-diff-dl/g4man; S=/home/user/wt-diff-dl/signal; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; N="nice -n 10"; until grep -q ^DONEB $W/qB.log; do sleep 3; done
cp $W/run/g1/ema.pkl nets/g1.pkl; cp $W/run/z1/ema.pkl nets/z1.pkl; for s in 0 1; do python3 usual.py nets/z$s.pkl nets/u$s.pkl; done; cp $W/run/g1/log.json logs/g1.json; cp $W/run/z1/log.json logs/z1.json
for n in g1 u1 u0; do echo "== $n"; ./stepA.sh $n nets/$n.pkl 2>/dev/null; done; echo SCORED
[ -d $W/vm/live-s0 ] || cp -r $W/live/live-s0 $W/vm/; F=$(for n in g0 g1 u0 u1 h0 h1 live; do echo $W/vm/$n-s0; done); $N python3 hiss.py $W/man $F 2>/dev/null; $N python3 spread.py $F
(cd ../vary; $N python3 own.py $F; $N python3 steady.py $F) 2>/dev/null; $N python3 ../join/words.py $S/vm.json $F 2>/dev/null > $W/words-vm.txt; grep wrong $W/words-vm.txt
for n in u0 u1 g1 live; do echo "score2 $n"; $N python3 ../../controller-20261223/measure2/score2.py $W/vm/$n-s0 --texts $S/vm.json 2>/dev/null; done
$N python3 ../signal/dnsmos.py $F 2>/dev/null; echo DONEC
