#!/bin/bash
# The live page: the woman with the learned stops and the middle of two melodies, the same woman without them, and woman9. From the page people-live-14 of master.
#   bash page.sh <empty folder>          then: node page-check.mjs <folder>
# Needs: git with origin/master.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; code="$here/../../.."; out="$1"; mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || { echo "the folder is not empty"; exit 1; }
git -C "$(git -C "$code" rev-parse --show-toplevel)" archive origin/master geckopeach/snapshots/people-live-14 | tar -x -C "$out" --strip-components=3
cp "$code/stops.js" "$out/engine/"
cp "$code/data/new-voice-stops-woman.json" "$out/engine/data/"
python3 "$here/../../correction-woman-20261230/scripts/hooks.py" "$out/engine"
python3 "$here/hooks.py" "$out/engine"
python3 "$here/page.py" "$out"
