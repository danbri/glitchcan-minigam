#!/usr/bin/env bash
# Run from the repo root. The pinned motor imports these modules and tables.
# The deployment policy is measured separately and may differ from the pin.
set -euo pipefail
engine=(lucidleangoose/src/engine/ana/{controller.wasm,hand-table.json,palm-modes.json,thigh-modes.json,hip-wrap.js,{anatomy,contacts,ctrnn,hand,mechanics,motor,retina}-gpu.js})
if [[ $1 == engine ]]; then
  git ls-files --error-unmatch -s -- "${engine[@]}"
  exit
fi

[[ $1 == push && $(git rev-parse HEAD^) == "$GITHUB_SHA" ]]
checkpoints=lucidleangoose/docs/people-body/proprioception
guard=(
  "${engine[@]}" lucidleangoose/src/engine/ana/muscle-policy.json
  "$checkpoints/round-*.json" "$checkpoints/deployed.json" .github/workflows/ana-direct.yml
  lucidleangoose/scripts/ana-stance-{sync.sh,publish.sh,results.mjs}
  lucidleangoose/scripts/ana-check-policy.mjs
)
# Protect every file this publication adds, changes or removes, including
# renamed bundles. A checkpoint-only commit needs no viewer dependencies.
while IFS= read -r -d '' file; do guard+=(":(literal)$file"); done < <(
  git diff --no-renames --name-only -z HEAD^ HEAD
)
if ! git diff --quiet HEAD^ HEAD -- ana-preview/holosuite; then
  test -s "$ANA_BUILD_INPUTS"
  guard+=(ana-preview/holosuite lucidleangoose/scripts/ana-stage-holosuite.sh)
  while IFS= read -r -d '' file; do guard+=(":(literal)$file"); done < "$ANA_BUILD_INPUTS"
fi

# Shallow checkouts need FETCH_HEAD. Replay only our one publication.
for attempt in 1 2 3; do
  git fetch --depth=2 origin refs/heads/master
  tip=$(git rev-parse FETCH_HEAD)
  if [[ "$tip" == "$(git rev-parse HEAD)" ]]; then exit 0; fi
  if [[ "$tip" != "$(git rev-parse HEAD^)" ]]; then
    if ! git diff --exit-code --name-only --no-renames "$GITHUB_SHA" "$tip" -- "${guard[@]}"; then
      echo 'Ana inputs or publication files changed on master. Keep the artifact for reassessment.' >&2
      exit 1
    fi
    git rebase --onto "$tip" HEAD^
  fi
  if git push origin HEAD:master; then exit 0; fi
done
exit 1
