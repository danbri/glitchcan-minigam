#!/bin/bash
# after queue.sh: k2 goes on with the two sets (rule M6)
cd $(dirname $0); W=/home/user/wt-diff-dl/more/run; export TF_CPP_MIN_LOG_LEVEL=2
while pgrep -f "more/queue.sh|^/bin/bash ./queue.sh" > /dev/null; do sleep 5; done
for d in all old; do nice -n 10 python3 train4.py $W/k$d --set $d --seed 0 --steps 3000 --lr .001 --glr .005 --start /home/user/wt-diff-dl/r3net/run/k2/ema.pkl >> $W/k$d.log 2>&1 || echo "k$d stopped, code $?"; date -u; done; echo ALLDONE
