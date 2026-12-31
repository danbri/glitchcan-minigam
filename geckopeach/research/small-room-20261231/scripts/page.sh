#!/bin/bash
# The whole page people-live-21: four persons, dry or in a small room.   bash page.sh <empty folder>
#   then: node room-check.mjs <folder>     node ../../best-parts-20261231/scripts/page-check.mjs <folder>
# Needs: git with origin/master (people-live-20), python3. Texts: ../data/head.html, what.html.
set -e
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/engine.sh" "$1"
python3 "$here/page.py" "$1"
