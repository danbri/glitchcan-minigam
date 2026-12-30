#!/bin/sh
# Two processes say the texts.  sh say.sh <forms.json> <texts.json> <out folder> <form> ...      (NETS = folder with new-voice-away.*)
F=$1; T=$2; O=$3; shift 3; H=$(dirname "$0"); W=$(mktemp -d "$O.XXXX"); mkdir -p "$O"
python3 -c "
import json,sys; T=json.load(open(sys.argv[1])); k=list(T)
for z in (0,1): json.dump({i:T[i] for i in k[z::2]},open(f'{sys.argv[2]}/{z}.json','w'))" "$T" "$W"
for z in 0 1; do nice node "$H/../../high-sounds-20261229/scripts/say.mjs" "$F" "$NETS" "$W/$z.json" "$O" breath "$@" > "$W/$z.log" 2>&1 & done
wait; cat "$W"/*.log; python3 -c "import shutil,sys; shutil.rmtree(sys.argv[1])" "$W"
