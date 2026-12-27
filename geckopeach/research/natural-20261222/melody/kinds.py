"""ear and its parts for each kind of text (y w s l c), and the paired difference to the first folder.   python3 kinds.py <a.json> [<b.json> ...]     files of ear.py --json; words2.json beside the sound is used if it is there"""
import json, os, sys, numpy as np
K = 'ear near6 near9 fault7 utmos'.split(); NM = dict(y='yes/no', w='wh', q='questions', s='statements', l='lists', c='commas, long', a='all'); base = None
for f in sys.argv[1:]:
    D = {os.path.basename(k)[:-4]: [v[q] * 100 for q in K] for k, v in json.load(open(f)).items()}; I = sorted(D); d = os.path.dirname(next(iter(json.load(open(f))))); W = None
    if os.path.exists(d + '/words2.json'): w = json.load(open(d + '/words2.json')); W = {i: np.mean([w['wrong'][n][i] for n in w['wrong']]) for i in I}; N = sum(w['words'].values())
    print(f); base = base or D
    for k in 'ywqslca':
        J = [i for i in I if k == 'a' or i[0] in ('yw' if k == 'q' else k)]
        if not J: continue
        v = np.array([D[i] for i in J]); e = np.array([D[i][0] - base[i][0] for i in J]); se = lambda x: x.std(ddof=1) / len(x) ** .5
        print('  %-13s n %2d  ' % (NM[k], len(J)) + ' '.join('%s %5.1f' % q for q in zip(K, v.mean(0))) + '  SE %.1f' % se(v[:, 0]) + ('   minus first %+.1f +- %.1f' % (e.mean(), se(e)) if D is not base else '') + ('   wrong words %.1f' % sum(W[i] for i in J) if W else ''))
