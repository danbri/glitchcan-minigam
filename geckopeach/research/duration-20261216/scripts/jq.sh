#!/bin/bash
# jq.sh jobfile: lines "dir voices judge" (voices comma-separated); serial, nice 10 (prosody2 judge2.py, clean + tel).
# The run's manifest voices are set to <voices> for the job (judge2.py judges every voice in the manifest), then restored.
R=$(cd "$(dirname "$0")/../../../.." && pwd)
while read d vs j; do [ -z "$d" ] && continue; s=$(date +%s)
  cp $d/manifest.json $d/manifest.full.json
  python3 -c "import json;m=json.load(open('$d/manifest.json'));m['voices']='$vs'.split(',');json.dump(m,open('$d/manifest.json','w'))"
  nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/judge2.py $R $d $j
  mv $d/manifest.full.json $d/manifest.json
  echo "$(date +%H:%M) $d $vs $j $(( $(date +%s)-s ))s"; done < $1
