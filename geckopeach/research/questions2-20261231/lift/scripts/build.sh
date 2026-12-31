#!/bin/bash
# The engine of people-live-23 (master) with the weaker lift, for tests.   bash build.sh <empty folder> [-2]
set -e
here="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$1"; [ -z "$(ls -A "$1")" ] || { echo "$1 is not empty"; exit 1; }
git -C "$(git -C "$here" rev-parse --show-toplevel)" archive --format=tar "origin/master:geckopeach/snapshots/people-live-23" | tar -x -C "$1"
echo '{"type":"module"}' > "$1/package.json"; python3 "$here/engine.py" "$1/engine" test $2
