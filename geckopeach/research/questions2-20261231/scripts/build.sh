#!/bin/bash
# The engine of people-live-22 with the second repair, for tests.   bash build.sh <empty folder>
set -e
here="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$1"; [ -z "$(ls -A "$1")" ] || { echo "$1 is not empty"; exit 1; }
cp -r "$here/../../../snapshots/people-live-22/." "$1"; echo '{"type":"module"}' > "$1/package.json"; python3 "$here/engine.py" "$1/engine" test
