"""Each short high peak of unheard.py, and the count for lower limits; fixed tones over 1 kHz.   python3 clicks.py <root> <net> ..."""
import sys, os, json, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../join2chk'); import faults as F
src = open(F.__file__).read(); G = {}
for lim in (15, 12, 10): ns = {'__name__': 'f'}; exec(src.replace('a - med > 15', f'a - med > {lim}'), ns); G[lim] = ns['one']
U = json.load(open('unheard.json'))
for n in sys.argv[2:]:
    c = {k: [] for k in G}
    for s in range(4):
        for i, q in json.load(open(f'{sys.argv[1]}/{n}-s{s}/info.json')).items():
            for k in G: c[k] += [(s, i, *z) for z in G[k](f'{sys.argv[1]}/{n}-s{s}/{i}.wav', q)['click']]
    print(n, {k: len(v) for k, v in c.items()}, c[15][:6], flush=True)
