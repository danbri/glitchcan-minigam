#!/bin/bash
# base.sh: the master bases of the confirm step (noise seed 7), from the transcripts of the weaka record: fresh and arctic
# DF for man and boy, MB for the woman, and the avoiced record's X for the girl (equal to master: verifybase.txt). Out: $S/<set>/base-s7
S=${S:-/tmp/claude-0/s/771556418488/scratchpad/release3/conf}; R=$(cd "$(dirname "$0")/../../weaka-20261221/runs" && pwd)
python3 - $S $R <<'PY'
import json, os, sys, glob
S, R = sys.argv[1:]
for st in ('fresh', 'arctic'):
    o = f'{S}/{st}/base-s7'; os.makedirs(o, exist_ok=True)
    for f in ('mos', 'hyp-parakeet-tdt', 'hyp-moonshine-base', 'hyp-hubert-large', 'hyp-whisper-small'):
        a, b = (json.load(open(f'{R}/{st}/{d}/{f}.json')) for d in ('DF', 'MB')); a['woman'] = b['woman']
        x = json.load(open(f'{R}/../../avoiced-20261221/runs/{st}/X/{f}.json'))['girl'] # the girl's aPreC, aPreVL came after DF; only ARCTIC 38 ("and a") changed again
        for p, q in ((x, a['girl']),) if isinstance(x, list) else ((x[c], a['girl'][c]) for c in x):
            if st == 'arctic': p[38] = q[38]
        a['girl'] = x; json.dump(a, open(f'{o}/{f}.json', 'w'), indent=0)
    m = json.load(open(f'{R}/{st}/DF/manifest.json')); json.dump({'sentences': m['sentences'], 'voices': ['man', 'woman', 'boy', 'girl'], 'seed': 7}, open(o + '/manifest.json', 'w'))
PY
