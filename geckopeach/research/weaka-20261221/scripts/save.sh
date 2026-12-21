#!/bin/bash
# save.sh: copy transcripts, manifests, knobs, UTMOS22 and changed.json of the scratch runs into runs/<set>/<name>/ (no
# audio). Copy of research/freshset-20261221/scripts/save.sh. Copy of research/dh2-20261221/scripts. Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
S=${S:-/tmp/claude-0/s/771556418488/scratchpad/wk/runs}; D=$(cd "$(dirname "$0")/.." && pwd)/runs
for o in $S/*/*/; do r=${o%/}; n=$(basename $r); st=$(basename $(dirname $r)); mkdir -p $D/$st/$n
  for f in $r/manifest.json $r/knobs.json $r/mos.json $r/changed.json $r/hyp-*.json; do [ -f "$f" ] && cp "$f" $D/$st/$n/; done; done
true
