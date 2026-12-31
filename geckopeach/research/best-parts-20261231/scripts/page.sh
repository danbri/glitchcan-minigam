#!/bin/bash
# The live page with four persons: the best man, the man before, the best woman, the woman before. From people-live-17 of origin/master.
#   bash page.sh <empty folder>          then: node page-check.mjs <folder>     and   node same.mjs <folder of people-live-17> <folder>
# Needs: git with origin/master; data/new-voice-stops-man.json of this branch.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; out="$1"; mkdir -p "$out"
git -C "$(git -C "$here" rev-parse --show-toplevel)" archive --format=tar "origin/master:geckopeach/snapshots/people-live-17" | tar -x -C "$out"
python3 "$here/engine.py" "$out/engine"
python3 "$here/page.py" "$out"
