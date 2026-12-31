#!/bin/bash
# The page with the new and the present man and woman, from people-live-19 of origin/master.   bash page.sh <empty folder>
# then: node ../../best-parts-20261231/scripts/page-check.mjs <folder>
set -e
here="$(cd "$(dirname "$0")" && pwd)"; out="$1"; mkdir -p "$out"
git -C "$(git -C "$here" rev-parse --show-toplevel)" archive --format=tar "origin/master:geckopeach/snapshots/people-live-19" | tar -x -C "$out"
python3 "$here/engine.py" "$out/engine" --persons "$(cat "$here/../data/persons.json")"
python3 "$here/page.py" "$out"
