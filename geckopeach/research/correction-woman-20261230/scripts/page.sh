#!/bin/bash
# The live page: the woman with and without her learned correction, woman9, and the man with his. From the page people-live-13 of master.
#   bash page.sh <empty folder>          then: node page-check.mjs <folder>
# Needs: git with origin/master, data/new-voice-correction-woman.* of this branch.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; code="$here/../../.."; out="$1"; mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || { echo "the folder is not empty"; exit 1; }
git -C "$(git -C "$code" rev-parse --show-toplevel)" archive origin/master geckopeach/snapshots/people-live-13 | tar -x -C "$out" --strip-components=3
cp "$code/correction.js" "$out/engine/"
cp "$code/data/new-voice-correction-woman.json" "$code/data/new-voice-correction-woman.bin" "$out/engine/data/"
python3 "$here/hooks.py" "$out/engine"
python3 "$here/page.py" "$out"
