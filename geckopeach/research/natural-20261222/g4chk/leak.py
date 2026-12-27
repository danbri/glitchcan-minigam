"""Are the texts G in earlier sets or in the training?   python3 leak.py      (texts E are not opened)   Also: texts of V, T20, M in the trainings of the two results."""
import json, re, os, pickle
H = os.path.dirname(os.path.abspath(__file__)) + '/../'; W = '/home/user/wt-diff-dl/'; n = lambda s: re.sub("[^a-z' ]", ' ', s.lower()).split(); gr = lambda w: {tuple(w[i:i + 4]) for i in range(len(w) - 3)}
tx = lambda p: [v if isinstance(v, str) else v['text'] for v in json.load(open(p)).values()]
G = json.load(open(H + 'g4chk/texts-g.json')); Q = {k: tx(H + f + '.json') for k, f in dict(N='join/texts-n', D='join/texts-d', M='melody/texts-m', M2='melody/texts-m2', S='sigchk/texts-s', J2='join2chk/texts').items() if os.path.exists(H + f + '.json')}
Q['C'] = tx(H + 'check/texts-c.json') if os.path.exists(H + 'check/texts-c.json') else []; vm = json.load(open(W + 'signal/vm.json')); t20 = json.load(open(W + 'signal/t20.json')); Q['V+M'], Q['T20'] = tx(W + 'signal/vm.json'), tx(W + 'signal/t20.json')
D = pickle.load(open(W + 'signal/data-rel2.pkl', 'rb')); R = {r['id']: r['text'] for r in json.load(open(W + 'bdl400/ref.json'))}; tid = {i.split('-')[-1] for i in [*vm, *t20]}
Q['training list'] = [R[i] for i in D if i in R]; print('data', len(D), 'last', max(D), '| ids of V+M', len(vm), list(vm)[:2], list(vm)[-2:], '| of them in the data file', sum(i in D or 'bdl-' + i in D for i in vm))
for k, v in Q.items(): X = [n(t) for t in v]; print(k, len(v), 'equal', [i for i, t in G.items() if n(t) in X], 'four words in a row', [(i, [' '.join(a) for x in X for a in gr(n(t)) & gr(x)][:2]) for i, t in G.items() if any(gr(n(t)) & gr(x) for x in X)])
tr = [n(t) for i, t in R.items() if i in D and i.split('-')[-1] not in tid]; print('V+M or T20 text equal to a training text:', [t for t in Q['V+M'] + Q['T20'] if n(t) in tr])
