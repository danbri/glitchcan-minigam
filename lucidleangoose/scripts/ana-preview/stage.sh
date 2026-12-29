#!/usr/bin/env bash
# Run in the clean source checkout after fetching master. No push or branch switch.
# Usage: bash scripts/ana-preview/stage.sh <fetched-master-sha> <new-worktree-path>
set -euo pipefail
cd "$(dirname "$0")/../.."
base=$(git rev-parse --verify "${1:?supply the current master commit}^{commit}")
target=$(realpath -m "${2:?supply a new worktree path}")
rev=$(git rev-parse --short=8 HEAD)
if [[ -e "$target" || -n $(git status --porcelain) ]]; then
  echo "Use a clean source checkout and an unused worktree path." >&2
  exit 1
fi
git cat-file -e "$base:ana-preview/index.html"
node tests/ana-articulated.test.js
node tests/wrist.test.js
node tests/hand-tissue.test.js
node tests/clothes-breath.test.js
node tests/ana-stretch.test.js
node tests/ana-terrain.test.js
node tests/ana-rise.test.js
node tests/ana-motor.test.js
node tests/ana-cleanup.test.js
git worktree add --detach --no-checkout "$target" "$base"
pages() { git -C "$target" "$@"; }
pages sparse-checkout set --no-cone '/ana-preview/'
pages checkout --detach "$base"

# Rebuild the entire studio so hashed chunks always match their importer.
# Only remove generated files in this newly created detached worktree.
studio="$target/ana-preview/studio"
pages rm -rq -- ana-preview/studio
SHIPPED=1 npm run build -- --outDir "$studio"
test -s "$studio/index.html"
cmp src/engine/ana/controller.wasm "$studio"/assets/controller-*.wasm
sed "s/SOURCE_REV/$rev/g" scripts/ana-preview/index.html > "$target/ana-preview/index.html"
pages rm -q --ignore-unmatch -- ana-preview/picnic.mp4
pages add -f -- ana-preview/index.html ana-preview/studio
# Reject a stale build, tracked changes made during the build or an out-of-scope diff.
test "$(git rev-parse --short=8 HEAD)" = "$rev"
git diff --quiet HEAD --
pages diff --cached --quiet "$base" -- . ':(exclude)ana-preview/studio/**' ':(exclude)ana-preview/index.html' ':(exclude)ana-preview/picnic.mp4'
pages diff --cached --shortstat "$base"
echo "Inspect the staged Ana build $rev in $target before committing."
