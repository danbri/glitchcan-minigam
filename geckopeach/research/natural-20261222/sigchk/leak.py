"""Are the texts S in earlier sets or in the training?   python3 leak.py      (texts E are not opened, only named here)"""
import json, re, os, pickle
H = os.path.dirname(os.path.abspath(__file__)) + '/../'; W = '/home/user/wt-diff-dl/'; n = lambda s: re.sub("[^a-z' ]", ' ', s.lower()).split(); gr = lambda w: {tuple(w[i:i + 4]) for i in range(len(w) - 3)}
S = json.load(open(H + 'sigchk/texts-s.json')); Q = {}
for k, f in dict(N='join/texts-n', C='check/texts-c', D='join/texts-d', M='melody/texts-m', M2='melody/texts-m2', J2='join2chk/texts').items():
    p = H + f + '.json'
    if os.path.exists(p): Q[k] = [v if isinstance(v, str) else v['text'] for v in json.load(open(p)).values()]
    else: print('no file', f)
Q['V+M'] = list(json.load(open(W + 'signal/vm.json')).values()); Q['V+M'] = [v if isinstance(v, str) else v['text'] for v in Q['V+M']]; D = pickle.load(open(W + 'signal/data-rel2.pkl', 'rb')); R = {r['id']: r['text'] for r in json.load(open(W + 'bdl400/ref.json'))}; Q['training list'] = [R[i] for i in D if i in R]; print(len(D), 'recordings,', len(Q['training list']), 'with text; last', max(D))
for k, v in Q.items(): X = [n(t) for t in v]; print(k, len(v), 'equal', [i for i, t in S.items() if n(t) in X], 'four words in a row', [(i, t) for i, t in S.items() if any(gr(n(t)) & gr(x) for x in X)])
