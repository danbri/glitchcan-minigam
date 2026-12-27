#!/usr/bin/env bash
# Sequential, standing-start gain searches. Only the five arm/hand groups vary.
set -eu
dir=${1:?supply a directory with frozen policies}
for task in pick bin; do
  init=$(node --input-type=module -e "import {gains} from './src/engine/ana/transfer.js';console.log(JSON.stringify(gains.$task))")
  for variant in app trial; do
    policy="docs/studies/rummage/$task-paths.bin"
    if [[ $variant == trial ]]; then policy="$dir/$task.paths.pi"; fi
    INIT="$init" SEED=3051 RETAIN=1 ROUNDS=${ROUNDS:-90} WIDTH=0.16 POLICY="$policy" \
      node scripts/ana-transfer.mjs "$task" train >"$dir/$task.$variant.retention"
  done
done
