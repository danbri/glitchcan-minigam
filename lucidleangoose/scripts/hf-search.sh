#!/bin/bash
# Searches that share one rented GPU. Run through hf-gpu.sh:
#   bash scripts/hf-search.sh <minutes> <lambda> "<seed> <start.json> <practice> <sigma> [<lambda>]"...
# The log has the centre of each generation, so a stopped job loses nothing. Method: docs/people-body/proprioception/quick.md
set -u
minutes=$1 lambda=$2; shift 2
export XDG_RUNTIME_DIR=/tmp SHARED=1 LANES=32 LAMBDA=$lambda BATCH=$((lambda*24))
out=/tmp/search; mkdir -p $out
for s in "$@"; do set -- $s; mkdir -p $out/$1
  LAMBDA=${5:-$lambda} BATCH=$((${5:-$lambda}*24)) \
  node --max-old-space-size=6000 scripts/ana-arm-search.mjs search $out/$1 $1 9999 ${BLOCKS:-32} docs/people-body/proprioception/cma/$2 $4 $3 2>&1 | grep --line-buffered -v "Warn\|XDG" | sed -u "s/^/$1 /" &
done
sleep $((minutes*60)); for d in $out/*/; do touch "$d/STOP"; done; wait
