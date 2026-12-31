#!/bin/bash
# The live page: the man with sharper pulses, with the first correction and without a correction, from the page people-live-9 of master.
#   bash page2.sh <empty folder>          then check it: node page-check2.mjs <folder>
set -e
here="$(cd "$(dirname "$0")" && pwd)"; code="$here/../../.."; first="$here/../../learned-correction-20261230/scripts"; out="$1"
bash "$first/page.sh" "$out"
cp "$code/data/new-voice-correction-sharp.json" "$code/data/new-voice-correction-sharp.bin" "$out/engine/data/"
python3 "$here/hooks2.py" "$out/engine"
python3 "$here/page2.py" "$out"
