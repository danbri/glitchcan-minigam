#!/bin/bash
# Speaking rate of the live man voice (comboP of research/combo-20261222) at 1.0, 1.1, 1.2: 60 sentences ("check"), 2 seeds.
# One judge in memory at a time. bash run.sh <release3 scripts dir> <work dir>; then table.py check live all man (R3_WORK = work dir).
P=$(cd "$(dirname "$0")" && pwd); export R3_WORK=$2; cd "$1" || exit 1
for m in h u p m s; do
  until [ "$(free -m | awk 'NR==2{print $7}')" -gt 3500 ]; do sleep 20; done
  nice -n 10 python3 -B run.py rl-$m check:60 7,8 $m $P/spec.json man
done
echo ALL DONE
