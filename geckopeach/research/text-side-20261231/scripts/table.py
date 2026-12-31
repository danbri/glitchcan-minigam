"""Differences between forms in the four judges.   python3 table.py <u,q scores of score.py> <scores of judges2.py> <first>:<second> ...      second minus first: mean (standard error), and in how many sentences it is higher
With `means` in place of the pairs: the means of all forms. UTMOS22, NISQA-TTS, SCOREQ, DistillMOS; `all` = mean of the four, each divided by the spread of the losses in DIV."""
import json, os, sys; import numpy as np
A, B = (json.load(open(f)) if os.path.exists(f) else {} for f in sys.argv[1:3]); M = [('UTMOS22', A, 'u'), ('NISQA', A, 'q'), ('SCOREQ', B, 'u'), ('DistillMOS', B, 'q')]
def g(J, k, n, i): return float(np.mean(J[n][i][k]))
if sys.argv[3] == 'means':
    print('| form | ' + ' | '.join(m[0] for m in M) + ' |')
    for n in A: print(f'| {n} | ' + ' | '.join('%.3f' % np.mean([g(J, k, n, i) for i in J[n]]) if n in J else '-' for _, J, k in M) + ' |')
else:
    print('| from -> to | ' + ' | '.join(m[0] for m in M) + ' |\n|---|---|---|---|---|')
    for p in sys.argv[3:]:
        a, b = p.split(':'); r = []
        for _, J, k in M:
            if a not in J or b not in J: r.append('-'); continue
            d = np.array([g(J, k, b, i) - g(J, k, a, i) for i in sorted(set(J[a]) & set(J[b]))]); r.append('%+.3f (%.3f) %d/%d' % (d.mean(), d.std(ddof=1) / len(d) ** .5, (d > 0).sum(), len(d)))
        print(f'| {a} -> {b} | ' + ' | '.join(r) + ' |')
