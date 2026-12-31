#!/bin/bash
# people-live-20 of origin/master with the two small repairs and the room.   bash engine.sh <empty folder>
# The four persons: ../data/persons.json. The options calm and drift: ../../regular-high-20261231/scripts/engine.py. No page text here: page.sh does all.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; out="$1"; mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || { echo "$out is not empty"; exit 1; }
git -C "$(git -C "$here" rev-parse --show-toplevel)" archive --format=tar "origin/master:geckopeach/snapshots/people-live-20" | tar -x -C "$out"
python3 "$here/../../regular-high-20261231/scripts/engine.py" "$out/engine" --persons "$(cat "$here/../data/persons.json")"
cp "$here/../../../room.js" "$here/../../../src/polish.js" "$out/engine/"
sed -i 's/20261231tune1/20261231room1/g' "$out"/index.html "$out"/engine/*.js
! grep -rl 'v=20261231tune1' "$out" 
