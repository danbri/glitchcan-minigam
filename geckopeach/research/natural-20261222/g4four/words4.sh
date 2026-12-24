#!/bin/bash
cd $(dirname $0); W=/home/user/wt-diff-dl/g4four; export OMP_NUM_THREADS=1
for s in bdl rms slt clb; do nice -n 10 python3 ../join/words.py $W/../signal/vm.json $W/vm/{a0,a1,h0,h1}-$s-s0 2>/dev/null | grep "^vm/" | cut -c1-200; done; echo END
