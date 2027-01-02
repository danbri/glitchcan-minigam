#!/bin/bash
# Speed series for a rented GPU. Run through hf-gpu.sh.
export XDG_RUNTIME_DIR=/tmp
one(){ BATCH=$1 LANES=$2 timeout 90 node scripts/ana-lab-speed.mjs ${3:-20} 2>&1 | grep -v "Warn\|^ *at \|XDG" | tail -6 | cut -c1-500; }
free -g | sed -n 2p
for c in "240 32" "480 32" "480 64" "960 32" "1920 32" "1920 64"; do echo "batch $c"; one $c; done
for n in 2 4 8; do echo "$n processes of 480 bodies"; for i in $(seq $n); do one 480 32 & done; wait; done
date
