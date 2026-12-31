"""Wrong words, counted by another program than words.py: all recognisers together and apart, paired differences with the standard error (sentences by lot).
  python3 words3.py <texts.json> <against> <name,name> <heard.json of hear.py> [<heard.json of ctc.py>] [cells=0|all|clear]
A text is compared as words and also with its words joined (two words that a recogniser writes as one are not wrong). A sentence has at most as many wrong words as words."""
import json, re, sys, numpy as np
A = [a for a in sys.argv[1:] if '=' not in a]; which = next((a[6:] for a in sys.argv if a.startswith('cells=')), '0'); T = {}; [T.update(json.load(open(f))) for f in A[0].split(',')]; against, names = A[1], A[2].split(','); J = [json.load(open(f)) for f in A[3:]]
NUM = {'2': 'two', '3': 'three', '3rd': 'third', '10': 'ten'}; US = dict(neighbor='neighbour', neighbors='neighbours', color='colour', gray='grey', oclock='oclock', grandads='grandads', granddad='grandad', mr='mister')
W = lambda s: [US.get(w, NUM.get(w, w)) for w in re.sub(r"[^a-z0-9 ]", '', s.lower().replace('-', ' ')).split()]
def wrong(t, h):
    n, m = len(t), len(h); D = np.full((n + 1, m + 1), 99); D[:, 0] = range(n + 1); D[0] = range(m + 1)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            b = min(D[i - 1, j - 1] + (t[i - 1] != h[j - 1]), D[i - 1, j] + 1, D[i, j - 1] + 1)
            if i > 1 and t[i - 2] + t[i - 1] == h[j - 1]: b = min(b, D[i - 2, j - 1])
            if j > 1 and h[j - 2] + h[j - 1] == t[i - 1]: b = min(b, D[i - 1, j - 2])
            D[i, j] = b
    return min(int(D[n, m]), n)
ids = [i for i in T if all(i in j[n] for j in J for n in [against, *names])]; N = np.array([len(W(T[i])) for i in ids]); ok = lambda c: which == 'all' and not c.startswith('clear') or which == 'clear' and c.startswith('clear') or f'_{which}_' in c
C = sorted(set.intersection(*[set(j[n][i]) for j in J for n in [against, *names] for i in ids])); C = [c for c in C if ok(c)]; R = {n: np.stack([np.array([[wrong(W(T[i]), W(j[n][i][c][k])) for c in C] for i in ids]) for j in J for k in range(len(j[n][ids[0]][C[0]]))], -1) for n in [against, *names]}
L = np.random.default_rng(3).integers(0, len(ids), (4000, len(ids))); kinds = sorted({c.split('_')[0] for c in C}); nr = R[against].shape[-1]; print(len(ids), 'texts', N.sum(), 'words', len(C), 'cells', nr, 'recognisers')
def d(x): return '%+.1f (%.1f)' % (100 * x.sum() / N.sum(), (100 * x[L].sum(1) / N[L].sum(1)).std())
print('| form | % | against ' + against + ' | ' + ' | '.join(['Whisper', 'Parakeet', 'HuBERT'][:nr] if nr > 1 else ['HuBERT']) + ' | ' + ' | '.join(kinds) + ' |'); print('|' + '---|' * (3 + nr + len(kinds)))
for n in [against, *names]: q = R[n] - R[against]; print(f'| {n} | %.1f | ' % (100 * R[n].mean((1, 2)).sum() / N.sum()) + ('' if n == against else d(q.mean((1, 2)))) + ' | ' + ' | '.join('' if n == against else d(q[..., k].mean(1)) for k in range(nr)) + ' | ' + ' | '.join('' if n == against else d(q[:, [c.startswith(k) for c in C]].mean((1, 2))) for k in kinds) + ' |')
