#!/bin/bash
# evald.sh <name> <net.pkl> ...: from text by the page's code (8 bit), V + M (or X=<texts> T=<set name>), seeds 0 to 3, clean; seeds 0 and 1 also behind the three devices of ../sigchk/device.py; scores (gate/score.py, DNSMOS) -> <set>.json here
# The device sounds are deleted after their score. One heavy process at a time.
cd $(dirname $0); W=/home/user/wt-diff-dl/device; T=${T:-vm}; X=${X:-/home/user/wt-diff-dl/signal/$T.json}; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1; N="nice -n 10"; mkdir -p $W/bin $W/$T $W/$T-dev
while [ $# -gt 0 ]; do n=$1; p=$2; shift 2
  [ -f $W/bin/$n.bin ] || $N python3 ../../../tools/export-net.py $p $W/bin/$n.bin --bits 8 | cut -c1-120
  for k in 0 1 2 3; do [ -f $W/$T/$n-s$k/info.json ] || $N node ../join/say.mjs $W/bin/$n.bin $X $W/$T/$n-s$k seed=$k | cut -c1-100; done
  $N python3 scoreall.py $W/$T/$n-s? || exit 1; $N python3 ../signal/dnsmos.py $W/$T/$n-s0 $W/$T/$n-s1 2>/dev/null
  for k in 0 1; do [ -f $W/$T-dev/$n-s$k+both/done ] && continue; $N python3 ../sigchk/device.py $W/$T-dev $n-s$k=$W/$T/$n-s$k; rm -r $W/$T-dev/$n-s$k+none; $N python3 scoreall.py $W/$T-dev/$n-s$k+* || exit 1; $N python3 ../signal/dnsmos.py $W/$T-dev/$n-s$k+* 2>/dev/null; rm $W/$T-dev/$n-s$k+*/*.wav; touch $W/$T-dev/$n-s$k+both/done; done
  python3 gather.py $W/$T $T.json; echo READY $n $(date -u +%H:%M)
done
