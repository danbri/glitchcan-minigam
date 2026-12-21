#!/bin/bash
# confirm.sh <fresh|arctic> <name> <knobs.json> <voices>: render the confirm set with knobs (run.sh, no UTMOS22 over all
# clips), then judge only the clips that differ from the master base <set>/MB (mergebase.py) with UTMOS22 and the four
# judges (judgediff.py, one re-judged unchanged clip per voice and condition). Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}; S=${S:-/tmp/claude-0/s/771556418488/scratchpad/wk/runs}
st=$1; n=$2; kf=$3; vs=$4; mkdir -p $S/$st/$n; [ -f $S/$st/$n/mos.json ] || echo '{}' > $S/$st/$n/mos.json
W=1 bash $R/geckopeach/research/weaka-20261221/scripts/run.sh $st $n $kf $vs
nice -n 10 python3 -I $R/geckopeach/research/weaka-20261221/scripts/judgediff.py $R $S/$st/MB $S/$st/$n utmos22,parakeet-tdt,moonshine-base,hubert-large,whisper-small --check 1
echo "$(date +%H:%M) confirmed $st $n"
