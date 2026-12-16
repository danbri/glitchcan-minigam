# UTMOS22 per clip of a render.py dir -> <dir>/mos.json {voice: [mos]}
import sys, os, json
repo, d = sys.argv[1:3]
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness import mos
from harness.render import load16k
m = json.load(open(os.path.join(d, 'manifest.json')))
p = mos.get('utmos22', threads=2)
res = {v: [float(p.score(load16k(os.path.join(d, f'{v}-{i:02d}.wav')))) for i in range(len(m['sentences']))] for v in m['voices']}
json.dump(res, open(os.path.join(d, 'mos.json'), 'w'))
