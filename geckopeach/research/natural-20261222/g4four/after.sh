#!/bin/bash
# After queue.sh: the test of rule G1 (README.md section 3). One process at a time.
cd $(dirname $0); W=/home/user/wt-diff-dl/g4four; while ! grep -q TRAINED $W/log/queue.log; do sleep 20; done; N="nice -n 10"; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; net() { [ $1 = m3 ] && echo ../speakers/nets/m3.pkl || echo $W/run/$1/ema.pkl; }
for k in ${RENDERS:-0 1}; do for n in h0 a0 h1 a1 m3; do ./eval.sh $n $(net $n) $k; done; python3 stats4.py $W/vm h0,h1 a0,a1 $(seq -s, 0 $k); python3 stats4.py $W/vm h0,h1 m3 $(seq -s, 0 $k); echo RENDER-$k; done
for s in bdl rms slt clb; do $N python3 ../speakers/hiss.py $W/vm/m3-$s-s0 $W/vm/{a0,a1,h0,h1}-$s-s0; done; echo HISS
for s in bdl rms slt clb; do $N python3 ../join/words.py $W/../signal/vm.json $W/vm/{a0,a1,h0,h1}-$s-s0 2>/dev/null | grep "^vm/" | cut -c1-200; done; echo END
