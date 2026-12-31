"""Is the last "or" of a question a choice?   Rule from the words only; python3 orrule.py <out of orpick.py> <table prefix> ...      prints what readers do for each class"""
import pickle, re, sys, numpy as np; from kinds import kind, HELP, root
FEW = set('so something anything some two three more other others another even any anyone anybody somebody someone whatever'.split()); ANY = set('any anyone anybody anything ever either'.split()); SUB = set('when while if that who which because before after unless until though where whether'.split()); PRO = set('i you he she it we they there'.split()); BE = {'am', 'is', 'are'}
def classes(words): # words: small letters, no marks
    w = [root(v) for v in words]; i = max(k for k, v in enumerate(w) if v == 'or'); after = w[i + 1:]
    if w[i:] == ['or', 'not'] or after[:1] == ['no']: return 'or not'
    if i == 0: return 'at the start'
    if after and after[0] in FEW: return 'or something, or two'
    if len(after) > 2 and after[0] in HELP and (after[1] in PRO or after[1] in ('the', 'this', 'that', 'your', 'my')) or len(after) > 2 and after[0] == 'do': return 'second question'
    if any(v in ANY for v in w[:i]): return 'any ... or'
    if any(v in SUB for v in after[1:]) or any(v in PRO for v in after[2:]): return 'a part after it'
    return 'long' if len(after) > 4 else 'short'
if __name__ == '__main__':
    import collections; from tables import Table; B = collections.OrderedDict()
    for o in pickle.load(open(sys.argv[1], 'rb')):
        w = [v.lower() for v in re.findall(r"[A-Za-z']+", o['text'])]
        if o['end'] is None or 'or' not in w: continue
        B.setdefault(classes(w), []).append((o['end'][0], o['end'][1], o['sex'], o['text'], o['reader']))
    if len(sys.argv) > 2:
        T = Table(*sys.argv[2:]); F = T.first
        for j, q in enumerate(T.S):
            w = [v.lower() for v in q['words']]
            if T.g[j] == '-' or 'or' not in w or kind(q['words'], q['ends']) in ('.', 'wh'): continue
            y = np.where(T.o[F[j]:F[j + 1]] > 0, T.y[F[j]:F[j + 1]], np.nan); l = y[-2:][np.isfinite(y[-2:])]
            if len(l) > 3: B.setdefault(classes(w), []).append((l[-1] - l.min(), l[-1] - np.nanmedian(y), T.g[j], ' '.join(q['words']), q['reader']))
    B['RULE no choice: more than 4 words after it, no second question, not at the start'] = [x for k, v in B.items() for x in v if k in ('a part after it', 'long', 'any ... or', 'or something, or two') and len([w for w in re.findall(r"[A-Za-z']+", x[3])][::-1][:[w.lower() for w in re.findall(r"[A-Za-z']+", x[3])][::-1].index('or')]) > 4]; B['all others'] = [x for k, v in B.items() if k[:4] != 'RULE' for x in v if x not in B[list(B)[-1]]]
    for k, v in B.items():
        u = np.array([[x[0], x[1]] for x in v]); h = u[:, 0] >= 2; e = (u[:, 0] >= 2) & (u[:, 1] > 0); print(f'\n{k}: {len(v)}, up by 2 or more {100 * h.mean():.0f} ({100 * (h.mean() * (1 - h.mean()) / len(h)) ** .5:.0f}) %, up and over the middle {100 * e.mean():.0f} %, women {np.mean([x[0] >= 2 for x in v if x[2] == "F"]) * 100:.0f} men {np.mean([x[0] >= 2 for x in v if x[2] == "M"]) * 100:.0f}, end over the middle {np.round(np.percentile(u[:, 1], [25, 50, 75]), 1)}')
        for x in v: print('   %+5.1f %+5.1f %s %s' % (x[0], x[1], x[2], x[3][-90:]))
