# Transcribe a render.py directory with one harness judge under harness augments (seeded per sentence).
#   python3 -I geckopeach/tools/errors/judge.py <repo> <dir> whisper-small|parakeet-tdt [clean,tel]
# Writes <dir>/hyp-<judge>.json {voice: {cond: [text]}}. Method: the geckopeach skill, "Error classes".
import sys, os, json
repo, d, jn = sys.argv[1:4]
conds = (sys.argv[4] if len(sys.argv) > 4 else 'clean,tel').split(',')
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness import judges, augment
from harness.render import load16k
m = json.load(open(os.path.join(d, 'manifest.json')))
j = judges.get(jn, threads=2)
res = {}
for v in m['voices']:
    res[v] = {}
    for c in conds:
        hs = []
        for i in range(len(m['sentences'])):
            x = load16k(os.path.join(d, f'{v}-{i:02d}.wav'))
            hs.append(j.transcribe(augment.apply(c, x, rng=i)))
        res[v][c] = hs
json.dump(res, open(os.path.join(d, f'hyp-{jn}.json'), 'w'), indent=0)
