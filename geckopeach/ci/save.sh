#!/usr/bin/env bash
# Copies the full-precision states of ended trainings out of the artifacts (they expire after 21 days). leg.mjs get put them into <state>; keep.mjs puts <out>/weights on the branch ml/geckospeach-weights.
set -eo pipefail
node "$(cd "$(dirname "$0")" && pwd)/save.mjs" "$2" "$1"
