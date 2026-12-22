"""Word misses before and after, from the confirm transcripts (four judges, clean + telephone), by word group.
python3 words.py  -> tables/words.md. A reference word is missed when the minimum-edit alignment substitutes or deletes it."""
import json, os, sys
import numpy as np
import sets
sys.path.insert(0, sets.GP)
from harness.text import normalise
D = os.path.join(sets.GP, 'research/release3-20261221/runs/confirm'); J = ['whisper-small', 'parakeet-tdt', 'moonshine-base', 'hubert-large']
def missed(r, h):
    n, m = len(r), len(h); C = np.zeros((n + 1, m + 1), int); C[:, 0] = range(n + 1); C[0] = range(m + 1)
    for i in range(1, n + 1):
        for j in range(1, m + 1): C[i, j] = min(C[i - 1, j - 1] + (r[i - 1] != h[j - 1]), C[i - 1, j] + 1, C[i, j - 1] + 1)
    i, j, o = n, m, np.zeros(n, int)
    while i > 0:
        if j > 0 and C[i, j] == C[i - 1, j - 1] + (r[i - 1] != h[j - 1]): o[i - 1] = r[i - 1] != h[j - 1]; i, j = i - 1, j - 1
        elif C[i, j] == C[i - 1, j] + 1: o[i - 1] = 1; i -= 1
        else: j -= 1
    return o
F = set('the a an and of to in on at for from with by as is was were are be been it its he she his her him they them their this that these those you your i we our my me but or if not no had has have will would can could so than then when there who what which into up out'.split())
G = [('all words', lambda w: 1), ('function words', lambda w: w in F), ('content words', lambda w: w not in F), ('"a"', lambda w: w == 'a'), ('"the"', lambda w: w == 'the'), ('"and"', lambda w: w == 'and'),
     ('content, first letters p t k c b d g', lambda w: w not in F and w[0] in 'ptkcbdg' and w[:2] not in ('th', 'ph', 'kn', 'ch', 'ce', 'ci')), ('content, first letter m n', lambda w: w not in F and w[0] in 'mn'),
     ('content, first letters s f th h sh', lambda w: w not in F and (w[0] in 'sfh' or w[:2] == 'th')), ('content, first letter l r w y', lambda w: w not in F and w[0] in 'lrwy'), ('content, first letter a vowel', lambda w: w not in F and w[0] in 'aeiou')]
o = ['Missed share (%), before -> after; both confirm sets, 4 judges, clean + telephone (letters, not phones, for the groups).', '', '| words | man | woman | boy | girl |', '|---|---|---|---|---|']
T = {}
for v, n in (('man', 'GC'), ('woman', 'GV-woman'), ('boy', 'GV-boy'), ('girl', 'GV-girl')):
    for k, d in enumerate(('base', n)):
        for st in ('fresh', 'arctic'):
            for j in J:
                H = json.load(open(f'{D}/{st}/{d}-s7/hyp-{j}.json'))[v]
                for c in ('clean', 'tel'):
                    for s, h in zip(sets.SETS[st], H[c]):
                        r = normalise(s); m = missed(r, normalise(h))
                        for q, (_, f) in enumerate(G):
                            t = T.setdefault((v, q, k), [0, 0])
                            for w, x in zip(r, m):
                                if f(w): t[0] += x; t[1] += 1
for q, (g, _) in enumerate(G): o.append(f'| {g} (n {T["man", q, 0][1]}) | ' + ' | '.join('%.1f -> %.1f' % tuple(100 * T[v, q, k][0] / T[v, q, k][1] for k in (0, 1)) for v in ('man', 'woman', 'boy', 'girl')) + ' |')
open(os.path.join(sets.GP, 'research/release3-20261221/tables/words.md'), 'w').write('\n'.join(o) + '\n'); print('\n'.join(o))
