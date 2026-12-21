#!/bin/bash
# save.sh: copy transcripts, manifests, knobs and UTMOS22 of the scratch runs into runs/<set>/<name>/ (no audio).
# Record: docs/geckopeach-freshset-20261221.md.
S=${S:-/tmp/claude-0/s/771556418488/scratchpad/fresh/runs}; D=$(cd "$(dirname "$0")/.." && pwd)/runs
for o in $S/*/*/; do r=${o%/}; n=$(basename $r); st=$(basename $(dirname $r)); mkdir -p $D/$st/$n
  for f in $r/manifest.json $r/knobs.json $r/mos.json $r/hyp-*.json; do [ -f "$f" ] && cp "$f" $D/$st/$n/; done; done
true
