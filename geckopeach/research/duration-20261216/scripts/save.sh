#!/bin/bash
# save.sh: copy transcripts, manifests, knobs and UTMOS22 of the scratch runs into research/duration-20261216/runs/ (no audio).
R=$(cd "$(dirname "$0")/../../../.." && pwd); S=${S:-/tmp/claude-0/s/771556418488/scratchpad/dur/runs}
for d in $S/*/; do n=$(basename $d); mkdir -p $R/geckopeach/research/duration-20261216/runs/$n
  cp $d/*.json $R/geckopeach/research/duration-20261216/runs/$n/ 2>/dev/null; done
