# geckopeach/tools/errors/judge.py on 16 kHz FLAC renders (<dir>/<voice>-<ii>.flac). Writes <dir>/hyp-<judge>.json.
#   python3 -I judge2.py <repo> <dir> whisper-small|parakeet-tdt|moonshine-base|hubert-large [clean,tel]
import sys, os, json
import numpy as np, soundfile as sf
repo, d, jn = sys.argv[1:4]
conds = (sys.argv[4] if len(sys.argv) > 4 else 'clean,tel').split(',')
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness import judges, augment
m = json.load(open(os.path.join(d, 'manifest.json')))
j = judges.get(jn, threads=2)
out = os.path.join(d, f'hyp-{jn}.json')
res = json.load(open(out)) if os.path.exists(out) else {}
for v in m['voices']:
    res.setdefault(v, {})
    for c in conds:
        if c in res[v]: continue
        hs = []
        for i in range(len(m['sentences'])):
            x, fs = sf.read(os.path.join(d, f'{v}-{i:02d}.flac'), dtype='float32'); assert fs == 16000
            hs.append(j.transcribe(augment.apply(c, x, rng=i)))
        res[v][c] = hs
json.dump(res, open(out, 'w'), indent=0)
