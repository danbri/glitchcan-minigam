#!/bin/sh
# Makes the 12 computer clips of pick.json, one render each.   sh render.sh <work folder> <folder of the glassvoice checkout> <src folder of our engine that knows the new rhythm network, as file:///.../src/>
# The engine: branch wip/geckospeach-ci (its rhythm part). Kokoro: kokoro.py. Then: python3 ../../natural-20261222/real/finish.py <work folder> glass . 11000
set -e
S=$1; H=$(cd "$(dirname "$0")" && pwd); N=$H/../../training-20261228/net; JOIN=${JOIN:-$H/../../natural-20261222/join}
mkdir -p "$S/src"
python3 - "$H/pick.json" "$S" <<'P'
import json, sys
P = json.load(open(sys.argv[1]))
for k in 'KPFOSB': json.dump({i: v['text'] for i, v in P.items() if i[0] == k}, open(f'{sys.argv[2]}/{k}.json', 'w'))
P
nice python3 "$H/kokoro.py" "$S/K.json" "$S/src"
nice node "$H/../scripts/glass.mjs" "$2/web" "$S/P.json" "$S/P" quality=hd speaker=thomas probe=1
nice node "$H/../scripts/glass.mjs" "$2/web" "$S/F.json" "$S/F" quality=fast speaker=thomas probe=1
nice node "$H/../scripts/man3.mjs" "$S/O.json" "$S/O"
nice node "$JOIN/say.mjs" "$N/sound-period-0-leg21.bin" "$S/S.json" "$S/S" voice=man rate=1.3 pitch=0.8 "src=$3"
nice node "$JOIN/say.mjs" "$N/sound-period-0-leg21.bin" "$S/B.json" "$S/B" voice=man rate=1.3 pitch=0.8 "src=$3" "pros=$N/rhythm-g144-1-leg6.json"
cp "$S"/[PFOSB]/[PFOSB][12].wav "$S/src/"
