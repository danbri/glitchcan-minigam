#!/bin/bash
# The live page: the man with and without the learned correction, from the page people-live-9 of master.
#   bash page.sh <empty folder>          then serve that folder and check it: node page-check.mjs <address>
# Needs: git with origin/master, this folder with data/new-voice-correction.*
set -e
here="$(cd "$(dirname "$0")" && pwd)"; code="$here/../../.."; out="$1"; mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || { echo "the folder is not empty"; exit 1; }
git -C "$(git -C "$code" rev-parse --show-toplevel)" archive origin/master geckopeach/snapshots/people-live-9 | tar -x -C "$out" --strip-components=3
cp "$code/geckospeach-core.js" "$code/correction.js" "$out/engine/"
cp "$code/data/new-voice-correction.json" "$code/data/new-voice-correction.bin" "$out/engine/data/"
python3 "$here/hooks.py" "$out/engine"
python3 "$here/page.py" "$out"
