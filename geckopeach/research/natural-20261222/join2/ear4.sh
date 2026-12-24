#!/bin/bash
# ear4.sh <name> ...   ear.py on the four seeds -> join2/e/<name>.json
export OMP_NUM_THREADS=1; J=/home/user/wt-diff-dl/join2
for n in "$@"; do [ -f $J/e/$n.json ] || nice -n 10 python3 /home/user/wt-ear/geckopeach/research/natural-20261222/ear/ear.py $J/e/$n --json $J/e/$n.json > $J/e/$n.log 2>&1; echo $n $(date -u +%T); done
