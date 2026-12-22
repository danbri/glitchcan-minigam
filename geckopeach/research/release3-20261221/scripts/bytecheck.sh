#!/bin/bash
# bytecheck.sh <repoA> <repoB>: 12 large-set sentences x 4 voices, default knobs, in both; compares md5. (Copy of the weaka script.)
F=${F:-/tmp/claude-0/s/771556418488/scratchpad/release3}
for R in "$1" "$2"; do o=$F/bc-$(basename $R); rm -rf $o; mkdir -p $o
python3 - $R $o <<'PY'
import sys, json, subprocess
R, o = sys.argv[1:3]
S = [s['text'] if isinstance(s, dict) else s for s in json.load(open(R + '/geckopeach/research/largeset-20261216/sentences.json'))]
items = [{'text': S[i], 'voice': v, 'out': f'{o}/{v}-{i}.wav'} for v in ['man', 'woman', 'boy', 'girl'] for i in range(0, 150, 13)]
p = subprocess.run(['nice', '-n', '10', 'node', R + '/geckopeach/tools/render-batch.mjs'], input=json.dumps({'knobs': {}, 'items': items}) + '\n', text=True, capture_output=True); print(p.stdout.strip()[:200])
PY
done
for v in man woman boy girl; do a=$(cd $F/bc-$(basename $1) && md5sum $v-*.wav | md5sum); b=$(cd $F/bc-$(basename $2) && md5sum $v-*.wav | md5sum); [ "$a" = "$b" ] && echo "$v SAME" || echo "$v DIFFERENT"; done
rm -rf $F/bc-$(basename $1) $F/bc-$(basename $2)
