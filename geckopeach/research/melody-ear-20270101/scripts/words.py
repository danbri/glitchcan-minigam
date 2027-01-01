"""Wrong words from hear.py.   python3 words.py <heard.json> <texts.json> [id,id,... only these]      %, paired differences against T with the standard error over the texts; clear speech: each word that two or more of the four recognisers miss"""
import json, os, sys, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../clear-words-20261231/scripts'); from words import clean, align
J, T = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; NAME = ('Whisper', 'Parakeet', 'Zipformer', 'Moonshine')
def once(h): # Whisper in a short window says a sentence two times now and then: only the first one counts
    v = h.split(); k = next((k for k in range(5, len(v)) if clean(' '.join(v[k:k + 3])) == clean(' '.join(v[:3]))), None); return ' '.join(v[:k])
def n(a, h): a, b = clean(a), clean(once(h)); return 0 if ''.join(a) == ''.join(b) else min(align(a, b)[0], len(a))
for p in 'wm':
    I = [i for i in T if all(i in J.get(p + k, {}) for k in 'TMR') and (not only or i in only)]
    if not I: continue
    W = np.array([len(clean(T[i])) for i in I]); C = list(J[p + 'T'][I[0]]); E = {k: np.array([[[n(T[i], h) for h in J[p + k][i][c]] for c in C] for i in I], float) for k in 'TMR'}; q = np.array([c.startswith('clear') for c in C]); print(p, len(I), 'texts,', W.sum(), 'words')
    for name, s in (('clear', q), ('noise, 0 dB', ~q)):
        t = E['T'][:, s].mean((1, 2)); print(f'  {name:12s}', '; '.join('%s %.1f %%' % (k, 100 * E[k][:, s].mean((1, 2)).sum() / W.sum()) + ('' if k == 'T' else ' (%+.1f, SE %.1f)' % (100 * (E[k][:, s].mean((1, 2)) - t).sum() / W.sum(), 100 * len(I) ** .5 * (E[k][:, s].mean((1, 2)) - t).std(ddof=1) / W.sum())) for k in 'TMR'))
    for i in I:
        for k in 'TMR':
            for c in (c for c in C if c.startswith('clear')):
                miss = {}
                for r, h in zip(NAME, map(once, J[p + k][i][c])):
                    if ''.join(clean(h)) == ''.join(clean(T[i])): continue
                    for a, b in align(clean(T[i]), clean(h))[1]:
                        if a is not None and (b is None or clean(T[i])[a] != clean(h)[b]): miss.setdefault(a, []).append(f'{r}: {clean(h)[b] if b is not None else "nothing"}')
                for a, v in miss.items():
                    if len(v) > 1: print('   clear:', p + k, i, c[-1], clean(T[i])[a], '->', '; '.join(v))
