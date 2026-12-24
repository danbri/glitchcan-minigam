"""Paired scores of ear.py (x 100; lower is better).   python3 cmp.py <control> <folder> ...   (<folder>.json of ear.py; <folder>/words2.json of join/words.py if it is there)"""
import sys, json, os, numpy as np
K = 'ear near6 near9 fault7 utmos'.split()
def load(f): return {os.path.basename(k)[:-4]: np.array([v[c] for c in K]) * 100 for k, v in json.load(open(f + '.json')).items()}
def words(f):
    p = f + '/words2.json'
    if not os.path.exists(p): return None
    return json.load(open(p))
if __name__ == '__main__':
    B = load(sys.argv[1]); G = dict(all=list(B)); G.update(V=[i for i in B if i.startswith('bdl')], q=[i for i in B if i[0] in 'yw'], M=[i for i in B if not i.startswith('bdl')]); G = {k: v for k, v in G.items() if len(v) > 3 and (k == 'all' or len(v) < len(B))}
    for f in sys.argv[1:]:
        if not os.path.exists(f + '.json'): continue
        A = load(f); o = '%-10s' % f.split('/')[-1]
        for g, I in G.items(): a = np.array([A[i] for i in I]); d = a - np.array([B[i] for i in I]); o += ' | %s %5.1f %+5.1f +- %.1f' % (g, a[:, 0].mean(), d[:, 0].mean(), d[:, 0].std(ddof=1) / len(I) ** .5) + (' (%s)' % ' '.join('%+.0f' % v for v in d.mean(0)[1:]) if g == 'all' else '')
        print(o)
