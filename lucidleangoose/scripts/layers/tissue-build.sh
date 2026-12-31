#!/bin/sh
# From lucidleangoose, sh scripts/layers/tissue-build.sh . <new output folder>
# Keep the historical two arguments. The body folder selects the whole source tree.
set -eu
[ "$#" = 2 ] || { head -3 "$0"; exit 1; }
exec "${PYTHON:-python3}" "$1/scripts/layers/derive-ana.py" "$2" --organs
