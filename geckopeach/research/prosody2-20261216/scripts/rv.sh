#!/bin/bash
# rv.sh name 'man knobs json' 'woman knobs json' [boy json] [girl json]: render the 50 Harvard sentences per voice with its
# own knobs (tools/errors/render.py), 16 kHz FLAC, manifest with all voices.
R=${REPO:-/home/user/glitchcan-minigam/.claude/worktrees/agent-ae42fdd1517310682}
P=$R/geckopeach/research/prosody2-20261216/scripts
cd /tmp/claude-0/s/771556418488/scratchpad/pros2
n=$1; shift; mkdir -p $n; vs=()
for v in man woman boy girl; do
  k=$1; shift || true; [ -z "$k" ] && break
  echo "$k" > $n/knobs-$v.json; vs+=($v)
  [ -f $n/$v-49.flac ] || VOICES=$v python3 $R/geckopeach/tools/errors/render.py $R $n $n/knobs-$v.json > $n/render-$v.log 2>&1
  python3 -I $P/tof.py $n
done
python3 - $n "${vs[@]}" <<'PY'
import json, sys, os
n, vs = sys.argv[1], sys.argv[2:]
m = json.load(open(os.path.join(n, 'manifest.json'))); m['voices'] = vs
json.dump(m, open(os.path.join(n, 'manifest.json'), 'w'))
PY
