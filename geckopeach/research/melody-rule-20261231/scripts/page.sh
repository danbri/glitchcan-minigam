#!/bin/bash
# The live page: man and woman, each with the repaired melody and the melody until now.   bash page.sh <new empty folder>
#   then: node ../../best-parts-20261231/scripts/page-check.mjs <folder>   and   node same.mjs <folder of people-live-20> <folder>
set -e
here="$(cd "$(dirname "$0")" && pwd)"; out="$1"; mkdir -p "$out"
cp -r "$here/../../../snapshots/people-live-20/." "$out"
python3 "$here/engine.py" "$out/engine"
python3 "$here/page.py" "$out"
