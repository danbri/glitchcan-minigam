"""Level against Kokoro on the 15 listening texts, before and after, with the pulses by rule and with those of his recording, for some random seeds.   python3 levels.py <out.json>"""
import json
from say import *
R = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../data/rule.json')); R.pop('wan'); V = Voice(); O = {}
PU = ('per', 'amp', 'weak', 'most', 'loud'); A = {'after': R, 'breath alone': {k: v for k, v in R.items() if k not in PU[:4]}, 'pulses alone': {k: v for k, v in R.items() if k in PU}}
for ins in ('rule', 'rec'):
    O[f'{ins} before'] = table(f'{ins} before', judge('listen', voice(V, 'listen', ins)))
    for n, r in A.items():
        for s in (1, 2, 3): O[f'{ins} {n} seed {s}'] = table(f'{ins} {n} seed {s}', judge('listen', voice(V, 'listen', ins, r, seed=s)))
json.dump(O, open(sys.argv[1], 'w'), indent=1)
