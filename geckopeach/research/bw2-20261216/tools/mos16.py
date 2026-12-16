# mos16.py REPO DIR : UTMOS22 and DNSMOS per clip of a render16 dir -> DIR/mos.json {voice: [utmos]}, DIR/dnsmos.json
import sys, os, json, soundfile as sf
repo, d = sys.argv[1:3]
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness import mos
m = json.load(open(os.path.join(d, 'manifest.json')))
rd = lambda v, i: sf.read(os.path.join(d, f'{v}-{i:02d}.flac'), dtype='float32')[0]
p = mos.get('utmos22', threads=2)
json.dump({v: [float(p.score(rd(v, i))) for i in range(len(m['sentences']))] for v in m['voices']}, open(os.path.join(d, 'mos.json'), 'w'))
if os.environ.get('DNS', '1') == '1':
    q = mos.get('dnsmos-sig', threads=2)
    json.dump({v: [q.scores(rd(v, i)) for i in range(len(m['sentences']))] for v in m['voices']}, open(os.path.join(d, 'dnsmos.json'), 'w'))
