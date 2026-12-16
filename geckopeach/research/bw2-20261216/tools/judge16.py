# judge16.py REPO DIR JUDGE [conds]: tools/errors/judge.py over 16 kHz FLAC (<v>-<i>.flac); writes DIR/hyp-JUDGE.json
import sys, os, json, soundfile as sf, numpy as np
repo, d, jn = sys.argv[1:4]
conds = (sys.argv[4] if len(sys.argv) > 4 else 'clean,tel').split(',')
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness import judges, augment
m = json.load(open(os.path.join(d, 'manifest.json')))
j = judges.get(jn, threads=2)
res = {}
for v in m['voices']:
    res[v] = {}
    for c in conds:
        hs = []
        for i in range(len(m['sentences'])):
            x, fs = sf.read(os.path.join(d, f'{v}-{i:02d}.flac'), dtype='float32'); assert fs == 16000
            hs.append(j.transcribe(augment.apply(c, x, rng=i)))
        res[v][c] = hs
json.dump(res, open(os.path.join(d, f'hyp-{jn}.json'), 'w'), indent=0)
