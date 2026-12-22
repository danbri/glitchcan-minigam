#!/bin/bash
# saveconf.sh: copy transcripts, UTMOS22, manifests and knobs (no audio) of the confirm step from the scratch into runs/confirm/<set>/<name>/.
D=$(cd "$(dirname "$0")/.." && pwd); C=${S:-/tmp/claude-0/s/771556418488/scratchpad/release3/conf}
for d in $C/*/*/; do t=$D/runs/confirm/$(basename $(dirname $d))/$(basename $d); mkdir -p $t; for f in hyp-*.json mos.json manifest.json knobs.json; do [ -f $d$f ] && cp $d$f $t/; done; done; exit 0
