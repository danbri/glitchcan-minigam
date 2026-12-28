#!/usr/bin/env bash
# Run from lucidleangoose against a frozen directory. Never write trainer weights.
set -eu
dir=${1:?frozen snapshot directory}
for task in ${TASKS:-dance bin pick}; do
  policy="$dir/$task.paths.pi"
  if [[ $task == bin && -n ${BIN_POLICY:-} ]]; then policy="$BIN_POLICY"; fi
  init=$(node --input-type=module -e "import {gains} from './src/engine/ana/transfer.js';console.log(JSON.stringify(gains.$task))")
  mode=(RETAIN=1 MIXED=1 REACH=1 WIDTH=0.18)
  if [[ $task == dance ]]; then mode=(FLUID=1 WIDTH=0.20); fi
  env "${mode[@]}" INIT="$init" SEED=${SEED:-5312} ROUNDS=${ROUNDS:-60} POLICY="$policy" \
    node scripts/ana-transfer.mjs "$task" train > "$dir/$task.mixed"
done
