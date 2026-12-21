#!/bin/bash
# scr-table.sh <name> [voices]: four-cell (Parakeet, Moonshine x clean, tel) table of an aa screen run against aa/AM and the
# medial "a" count by class (acount2.py), into research/avoiced-20261221/cmp/aa-<name>.txt. Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}; S=${S:-/tmp/claude-0/s/771556418488/scratchpad/wk/runs}; D=$R/geckopeach/research/weaka-20261221
n=$1; vs=${2:-man,woman,boy,girl}
NSENT=123 VOICES=$vs python3 -I $R/geckopeach/research/prosody3-20261216/scripts/cmp5.py $S/aa/AM $S/aa/$n 2>&1 | grep -v missing > $D/cmp/aa-$n.txt
REPO=$R python3 -I $D/scripts/acount2.py $S/aa/AM $S/aa/$n --voices $vs --judges parakeet-tdt,moonshine-base | sed 's/; VC heard.*//' >> $D/cmp/aa-$n.txt
cat $D/cmp/aa-$n.txt
