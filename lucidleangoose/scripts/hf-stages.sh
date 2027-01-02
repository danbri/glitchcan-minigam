#!/bin/bash
# Time of each GPU stage at several batch sizes. Run through hf-gpu.sh.
export XDG_RUNTIME_DIR=/tmp STAGES=1
nvidia-smi --query-gpu=utilization.gpu,utilization.memory,power.draw,clocks.sm --format=csv,noheader -l 5 > /tmp/smi &
for c in "32 32 8" "240 32 8" "960 32 8" "2400 32 5" "960 64 5"; do set -- $c
  echo "bodies $1 lanes $2"; : > /tmp/smi
  BATCH=$1 LANES=$2 timeout 200 node scripts/ana-lab-speed.mjs $3 2>&1 | grep -v "Warn\|^ *at \|XDG" | tail -5 | cut -c90-900; sort /tmp/smi | tail -2
done
date
