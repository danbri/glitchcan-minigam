"""Test texts in the training? Reads the data files that the trainings read (not the reports).   python3 leak.py
Prints counts and, for four words in a row that are shared, the two texts of the sets N C D E M M2 (T20 and V: only the number of the sentence)."""
import json, os, re, glob, pickle, sys
W = '/home/user/wt-diff-dl/'; H = os.path.dirname(os.path.abspath(__file__)) + '/../'; n = lambda s: re.sub("[^a-z' ]", ' ', s.lower().replace('\u2019', "'")).split(); gr = lambda w, k=4: {tuple(w[i:i + k]) for i in range(len(w) - k + 1)}
T20 = [i[4:] for i in open(W + 't20.txt').read().split()]; V = [i[4:] for i in open(H + 'pros/data/v20.txt').read().split()]; REF = {}
for f in glob.glob(W + 'r3spk/*/wav/ref.json') + [W + 'bdl400/ref.json']:
    for r in json.load(open(f)): REF[r['id']] = r['text']
Q = {}
for k, f in dict(N='join/texts-n', C='check/texts-c', D='join/texts-d', E='join/texts-e', M='melody/texts-m', M2='melody/texts-m2', J2='join2chk/texts').items(): d = json.load(open(H + f + '.json')); Q[k] = [v if isinstance(v, str) else v['text'] for v in d.values()]
Q['T20'] = [REF['bdl-' + i] for i in T20]; Q['V'] = [REF['bdl-' + i] for i in V]
def test(name, ids, texts):
    b = [i[4:] for i in ids]; X = {' '.join(n(t)) for t in texts}; G = {}
    for t in texts:
        for g in gr(n(t)): G.setdefault(g, t)
    print(f'\n{name}: {len(ids)} sentences, last {max(b)}, T20 {len(set(b) & set(T20))}, V {len(set(b) & set(V))}, after b0148: {sum(i > "b0148" for i in b)}, after b0450: {sum(i > "b0450" for i in b)}')
    for k, v in Q.items():
        e = [t for t in v if ' '.join(n(t)) in X]; h = [(t, G[g]) for t in v for g in list(gr(n(t)) & set(G))[:1]]; print(f'   {k}: {len(v)} texts, equal {len(e)}, with 4 words in a row {len(h)}', [] if k in ('T20', 'V') else h)
if __name__ == '__main__':
    for s in ('bdl', 'rms', 'slt', 'clb'):
        D = pickle.load(open(W + f'r3spk/data/{s}.pkl', 'rb')); I = [i for i in D if D[i]['split'] == 'train' and i[4:] <= 'b0148']; test('m2/m3 ' + s, I, [REF[i] for i in I])
    for f in ('r3net/data-rel2.pkl', 'join2/k8.pkl', 'join2/lev.pkl', 'vary/data.pkl', 'pros/feats.json'):
        if not os.path.exists(W + f): print('\nnot found', f); continue
        D = json.load(open(W + f)) if f.endswith('json') else pickle.load(open(W + f, 'rb')); I = [i for i in D if isinstance(i, str) and re.fullmatch(r'bdl-[ab]\d{4}', i)] if isinstance(D, dict) else []; c = {}
        for i in I: c[D[i].get('split', '-') if isinstance(D[i], dict) else '-'] = c.get(D[i].get('split', '-') if isinstance(D[i], dict) else '-', 0) + 1
        print('\n', f, type(D).__name__, len(I), 'bdl sentences by split', c, 'last', max(I) if I else None, 'T20 in it', len({i[4:] for i in I} & set(T20)))
