#!/usr/bin/env bash
# Execute on the same snapshot that supplied the current default and continuation.
set -euo pipefail
artifact=$1
trainer=$2
run=$3
count=$4
policy=src/engine/ana/muscle-policy.json
records=docs/people-body/proprioception
git diff --quiet -- "$policy" "$records" ../ana-preview/holosuite
git diff --cached --quiet
node scripts/ana-check-policy.mjs
node scripts/ana-stance-results.mjs "$artifact" "$trainer" "$run" "$count"
node scripts/ana-viewer-weights.mjs
git add -- "$records" ../ana-preview/holosuite/weights
if ! git diff --quiet -- "$policy"; then
  SHIPPED=1 npm run build:holosuite
  bash scripts/ana-stage-holosuite.sh
  git add -- "$policy"
  round=$(node -p 'require("./src/engine/ana/muscle-policy.json").round')
  git commit -m "Deploy Ana stance round $round with paired six-body measurements (run $run)"
else
  git commit -m "Publish latest Holosuite weights and retain evaluated policy from run $run"
fi
