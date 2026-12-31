#!/bin/bash
# The live page: the man with the learned correction, with and without clear hisses, from the page people-live-9 of master.
#   bash page3.sh <empty folder>          then check it: node page-check3.mjs <folder>     and   node same3.mjs <folder of people-live-9> <folder>
set -e
here="$(cd "$(dirname "$0")" && pwd)"; out="$1"
bash "$here/../../correction-other-half-20261230/scripts/page2.sh" "$out"
python3 "$here/page3.py" "$out"
