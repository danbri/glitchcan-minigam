"""The split, and the proof that no training text is a text of a test set.  python3 check.py            reads <spk>/wav/ref.json and split.json; writes split.json; prints counts only, no text.
Equal = the same words after small letters and removal of all signs but '. Also counted: shared runs of 4 words (not a reason to drop, but for T20 and V they are listed by number)."""
import json, os, re, sys, glob, hashlib
W = '/home/user/wt-diff-dl/'; S = W + 'r3spk/'; H = os.path.dirname(os.path.abspath(__file__)) + '/../'; n = lambda s: ' '.join(re.sub("[^a-z' ]", ' ', s.lower().replace('\u2019', "'")).split()); gr = lambda s: {tuple(s.split()[i:i + 4]) for i in range(len(s.split()) - 3)}
B = {r['id'][4:]: r['text'] for r in json.load(open(W + 'bdl400/ref.json'))}; T20 = [i[4:] for i in open(W + 't20.txt').read().split()]; V = [i[4:] for i in open(H + 'pros/data/v20.txt').read().split()]; assert len(T20) == len(V) == 20 and not set(T20) & set(V)
Q = {'T20': [B[i] for i in T20], 'V': [B[i] for i in V]}
for k, f in dict(N='join/texts-n', C='check/texts-c', D='join/texts-d', E='join/texts-e', M='melody/texts-m', M2='melody/texts-m2').items(): d = json.load(open(H + f + '.json')); Q[k] = [v['text'] if isinstance(v, dict) else v for v in d.values()]
Q = {k: [n(t) for t in v] for k, v in Q.items()}; assert all(all(v) for v in Q.values()); X = {t: k for k in Q for t in Q[k]}; print('test texts:', {k: len(v) for k, v in Q.items()})
def split_of(i, text):
    """split of one sentence by its number and by its text"""
    a = i[4:]; assert a <= 'b0450', 'sealed'; s = 'T20' if a in T20 else 'V' if a in V else 'train'; e = X.get(n(text))
    return s if s != 'train' or not e else 'out:' + e
if __name__ == '__main__':
    bad = json.load(open(S + 'drop.json')) if os.path.exists(S + 'drop.json') else {}; O = {}; tr = {}
    for f in sorted(glob.glob(S + '*/wav/ref.json')):
        s = f.split('/')[-3]; R = json.load(open(f)); o = {r['id']: ('out:' + bad[r['id']] if r['id'] in bad and split_of(r['id'], r['text']) == 'train' else split_of(r['id'], r['text'])) for r in R}; O.update(o); c = {}
        for v in o.values(): c[v] = c.get(v, 0) + 1
        tr.update({r['id']: n(r['text']) for r in R if o[r['id']] == 'train'}); print(s, len(R), c, 'texts that differ from bdl at the same number:', sum(n(r['text']) != n(B[r['id'][4:]]) for r in R if r['id'][4:] in B), 'last sentence', max(o))
    json.dump(O, open(S + 'split.json', 'w'), indent=0); tx = set(tr.values()); eq = {k: sum(t in tx for t in v) for k, v in Q.items()}; print(len(tr), 'training sentences,', len(tx), 'different texts; texts of the test sets in the training:', eq); assert not any(eq.values()) and max(i[4:] for i in O) <= 'b0450'
    G = {}
    for i, t in tr.items():
        for g in gr(t): G.setdefault(g, set()).add(i[4:])
    print('test texts with a run of 4 words that is in the training:', {k: sum(any(g in G for g in gr(t)) for t in v) for k, v in Q.items()}); print('PROOF OK: no training text is equal to a text of', ', '.join(Q))
