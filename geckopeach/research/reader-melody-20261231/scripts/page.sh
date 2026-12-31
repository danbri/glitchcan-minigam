#!/bin/bash
# The live page with the melody of one reading beside the melody until now.   bash page.sh <empty folder> <folder with new-voice-tune.json and .bin>
#   then: node ../../best-parts-20261231/scripts/page-check.mjs <folder>     and   WHO=mantune,womantune node same.mjs <folder of people-live-19> <folder>
set -e
here="$(cd "$(dirname "$0")" && pwd)"; out="$1"; mkdir -p "$out"
cp -r "$here/../../../snapshots/people-live-19/." "$out"
python3 "$here/engine.py" "$out/engine" "$2"
python3 "$here/page.py" "$out"
