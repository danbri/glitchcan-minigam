#!/bin/bash
# lane.sh <judges> <run dir> [<run dir> ...]: judge each run dir with each judge in turn (clean + tel; prosody2
# judge2.py; skips a judge whose hyp file exists; waits for the run's mos.json, written when its renders are done). Two lanes at a time keep the 4 cores at 2 heavy processes.
# Copy of research/freshset-20261221/scripts/lane.sh. Copy of research/dh2-20261221/scripts. Record: docs/geckopeach-avoiced-20261221.md.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}; js=$1; shift
for o in "$@"; do until [ -f $o/mos.json ]; do sleep 30; done; for j in ${js//,/ }; do
  [ -f $o/hyp-$j.json ] || { nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/judge2.py $R $o $j; echo "$(date +%H:%M) $j $o"; }
done; done
