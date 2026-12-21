#!/bin/bash
# bytecheck.sh <repoA> <repoB>: render 12 large-set sentences x 4 voices with default knobs in both, compare md5
F=${F:-/tmp/claude-0/s/771556418488/scratchpad/pitch}
for R in "$1" "$2"; do o=$F/bc-$(basename $R); rm -rf $o; mkdir -p $o
python3 - $R $o <<'PY'
import sys, json, subprocess
R, o = sys.argv[1:3]
S = [s['text'] if isinstance(s, dict) else s for s in json.load(open(R + '/geckopeach/research/largeset-20261216/sentences.json'))]
items = [{'text': S[i], 'voice': v, 'out': f'{o}/{v}-{i}.wav'} for v in ['man', 'woman', 'boy', 'girl'] for i in range(0, 150, 13)]
p = subprocess.run(['node', R + '/geckopeach/tools/render-batch.mjs'], input=json.dumps({'knobs': {}, 'items': items}) + '\n', text=True, capture_output=True); print(p.stdout.strip()[:200])
PY
done
a=$(cd $F/bc-$(basename $1) && md5sum *.wav | md5sum); b=$(cd $F/bc-$(basename $2) && md5sum *.wav | md5sum); echo "A $a"; echo "B $b"; [ "$a" = "$b" ] && echo SAME || echo DIFFERENT
