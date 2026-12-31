#!/bin/bash
# The whole page: woman and man with louder very short questions, the woman until now, dry.   bash page.sh <empty folder>
#   then: node ../../best-parts-20261231/scripts/page-check.mjs <folder>
# Needs: git with origin/master (people-live-22), python3. No other files.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; out="$1"; mkdir -p "$out"; [ -z "$(ls -A "$out")" ] || { echo "$out is not empty"; exit 1; }
git -C "$(git -C "$here" rev-parse --show-toplevel)" archive --format=tar "origin/master:geckopeach/snapshots/people-live-22" | tar -x -C "$out"
python3 "$here/engine.py" "$out/engine"
python3 "$here/page.py" "$out"
