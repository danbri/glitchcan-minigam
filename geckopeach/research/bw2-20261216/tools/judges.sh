#!/bin/bash
# judges.sh DIR... : the four harness judges, one process at a time, niced, clean + tel, on render16 dirs
B=/tmp/claude-0/s/771556418488/scratchpad/bw2; T=$(dirname $0)
for d in "$@"; do for j in parakeet-tdt moonshine-base hubert-large whisper-small; do
  [ -f $B/r/$d/hyp-$j.json ] || nice -n 10 python3 -I $T/judge16.py $B/var/base $B/r/$d $j > $B/r/$d.$j.log 2>&1
done; done
