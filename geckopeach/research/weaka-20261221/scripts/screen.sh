#!/bin/bash
# screen.sh <name> <knobs.json> [voices]: render the aa screen set (run.sh aa, no UTMOS22 over all clips), then judge only the
# clips that differ from the master run aa/AM (judgediff.py: UTMOS22, Parakeet, Moonshine). Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}; S=${S:-/tmp/claude-0/s/771556418488/scratchpad/wk/runs}
n=$1; kf=$2; vs=${3:-man,woman,boy,girl}; mkdir -p $S/aa/$n; [ -f $S/aa/$n/mos.json ] || echo '{}' > $S/aa/$n/mos.json
W=1 bash $R/geckopeach/research/weaka-20261221/scripts/run.sh aa $n $kf $vs
nice -n 10 python3 -I $R/geckopeach/research/weaka-20261221/scripts/judgediff.py $R $S/aa/AM $S/aa/$n utmos22,parakeet-tdt,moonshine-base | grep -v check
echo "$(date +%H:%M) screened $n"
