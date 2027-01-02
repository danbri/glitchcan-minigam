#!/bin/bash
# How many bodies and processes fill the GPU. Run through hf-gpu.sh. 30 blocks, so that the start counts less.
export XDG_RUNTIME_DIR=/tmp LANES=64
one(){ BATCH=$1 timeout 150 node --max-old-space-size=6000 scripts/ana-lab-speed.mjs $2 2>&1 | grep -v "Warn\|^ *at \|XDG" | tail -5 | cut -c90-900; }
echo stages; STAGES=1 one 960 10
for c in "960 1" "960 2" "960 4" "480 8" "1536 3"; do set -- $c
  echo "$2 processes of $1 bodies"; nvidia-smi --query-gpu=utilization.gpu,power.draw,memory.used --format=csv,noheader -l 4 > /tmp/smi & M=$!
  for i in $(seq $2); do one $1 30 & done; wait $(jobs -p | grep -v "^$M$"); kill $M; sort -n /tmp/smi | tail -n 3 | tr '\n' ';'; free -g | sed -n 2p
done
date
