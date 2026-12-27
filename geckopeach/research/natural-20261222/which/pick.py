"""The 14 sentences of bdl for which.html, by the rule of README.md, section 3.   python3 pick.py  -> prints them, writes pick.json (the two of P are added by hand from people.py)"""
import json, os, pickle, random
H = os.path.dirname(os.path.abspath(__file__)); W = '/home/user/wt-diff-dl/'; KINDS = ['R', 'HH', 'HO', 'HX', 'OH', 'OO', 'K']
D = pickle.load(open(W + 'r3spk/data/bdl.pkl', 'rb')); T = {r['id']: r['text'] for r in json.load(open(W + 'bdl400/ref.json'))}
OUT = {
    'in real.html or ladder.html': '0063 0073 0017 0019 0048 0070', 'in older listening files': '0004 0006 0013 0016',
    'name of a person, a place or a people': '0109 0120 0122 0125 0129 0131 0148', 'wounds or killing': '0126 0147', 'old or rare words': '0027 0107 0141'}
READ = {'bdl-b0145': 'Besides, he had not whipped the big owl in the forest.'}  # the words as bdl says them; the text of the corpus has "had he not"
def length(i): a = [x[1] for x in D[i]['al'] if x[2] >= 0]; return a[-1][3] - a[0][0]
held = [i for i in D if D[i]['split'] in ('T20', 'V')]; no = {'bdl-b' + n for v in OUT.values() for n in v.split()}; assert no <= {*held}
P = sorted((i for i in held if i not in no and 1.8 <= length(i) <= 3.2), key=length); assert len(P) == 14, len(P); r = random.Random(20261224); o = {}
for n, g in ((1, P[:7]), (2, P[7:])):  # each kind gets one of the seven short sentences and one of the seven long ones
    r.shuffle(g)
    for k, i in zip(KINDS, g): o[k + str(n)] = dict(text=READ.get(i, T[i].replace(' -- ', ', ')), id=i, set=D[i]['split'], source='CMU ARCTIC, bdl, ' + i[4:], speech=round(length(i), 2))
old = json.load(open(H + '/pick.json')) if os.path.exists(H + '/pick.json') else {}; o = {**{k + n: o[k + n] for k in KINDS for n in '12'}, **{k: v for k, v in old.items() if k[0] == 'P'}}
json.dump(o, open(H + '/pick.json', 'w'), indent=1)
for k, v in o.items(): print(k, *v.values())
