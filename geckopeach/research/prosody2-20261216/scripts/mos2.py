# UTMOS22 and DNSMOS (sig, bak, ovrl, p808) per clip of a render dir of 16 kHz FLAC -> <dir>/mos.json {voice: [utmos22]},
# <dir>/dnsmos.json {voice: {sig|bak|ovrl|p808: [..]}}.   python3 -I mos2.py <repo> <dir>
import sys, os, json
import soundfile as sf
repo, d = sys.argv[1:3]
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness import mos
m = json.load(open(os.path.join(d, 'manifest.json')))
u = mos.get('utmos22', threads=2)
X = {v: [sf.read(os.path.join(d, f'{v}-{i:02d}.flac'), dtype='float32')[0] for i in range(len(m['sentences']))] for v in m['voices']}
if not os.path.exists(os.path.join(d, 'mos.json')):
    json.dump({v: [float(u.score(x)) for x in X[v]] for v in X}, open(os.path.join(d, 'mos.json'), 'w'))
if not os.path.exists(os.path.join(d, 'dnsmos.json')):
    p = mos.get('dnsmos-sig', threads=2)
    D = {}
    for v in X:
        r = [p.scores(x) for x in X[v]]
        D[v] = {k: [float(q['dnsmos-' + k]) for q in r] for k in ['sig', 'bak', 'ovrl', 'p808']}
    json.dump(D, open(os.path.join(d, 'dnsmos.json'), 'w'))
