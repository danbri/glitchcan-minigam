#!/bin/bash
# lr3.sh <name> '<man knobs>' '<woman knobs>' '<boy knobs>' '<girl knobs>': render the 150 large-set Harvard sentences
# per voice with its own knobs (prosody2 scripts/lrender.py, 16 kHz FLAC) into $S/<name>, manifest with all 4 voices.
# An empty string skips a voice. REPO = this checkout.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}
S=${S:-/tmp/claude-0/s/771556418488/scratchpad/pros3}
L=$R/geckopeach/research/prosody2-20261216/scripts/lrender.py
n=$1; shift; mkdir -p $S/$n; vs=()
for v in man woman boy girl; do
  k=$1; shift || true; [ -z "$k" ] && continue
  echo "$k" > $S/$n/knobs-$v.json; vs+=($v)
  [ -f $S/$n/$v-149.flac ] || REPO=$R python3 $L $S/$n $S/$n/knobs-$v.json $v > $S/$n/render-$v.log 2>&1
done
python3 - $S/$n "${vs[@]}" <<'PY'
import json, sys, os
n, vs = sys.argv[1], sys.argv[2:]
m = json.load(open(os.path.join(n, 'manifest.json'))); m['voices'] = vs
json.dump(m, open(os.path.join(n, 'manifest.json'), 'w'))
PY
