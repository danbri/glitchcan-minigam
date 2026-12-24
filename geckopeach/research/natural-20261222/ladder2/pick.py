"""The four sentences of the ladder and the four sentences for the choice of the fit, by the rule of README.md, section 2.   python3 pick.py  -> pick.json"""
import json, pickle, random, re
W = '/home/user/wt-diff-dl/'
D = pickle.load(open(W + 'r3spk/data/bdl.pkl', 'rb')); R = {r['id']: r['text'] for r in json.load(open(W + 'bdl400/ref.json'))}
T20, V = open(W + 't20.txt').read().split(), open(W + 'pros/v20.txt').read().split()
HEARD = {'bdl-b0004', 'bdl-b0006', 'bdl-b0013', 'bdl-b0016'}  # in listening files of ../ctrl and ../pros
NAMES = re.compile(r'Gregson|Philip|Pierre|MacDougall|Thorpe|Churchill')
def length(i): a = [x[1] for x in D[i]['al'] if x[2] >= 0]; return a[-1][3] - a[0][0]
def pool(S): return sorted((i for i in S if i not in HEARD and not NAMES.search(R[i])), key=length)
r = random.Random(20261224); o = {}
for name, S in (('ladder', T20), ('fit', V)):
    P = pool(S); n = len(P); G = [P[k * n // 4:(k + 1) * n // 4] for k in range(4)]; o[name] = {}
    for k, g in enumerate(G):
        r.shuffle(g); i = next((i for i in g if (',' in R[i]) == (k == 2)), g[0]); o[name][i] = dict(text=R[i], speech=round(length(i), 2), split=D[i]['split'], from_=len(g))
train = {i for i in D if D[i]['split'] == 'train'}; assert not train & {*o['ladder'], *o['fit']}
json.dump(o, open('pick.json', 'w'), indent=1); print(json.dumps(o, indent=1))
