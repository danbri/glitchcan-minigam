"""ear.py of folders with four seeds: mean of the seeds, paired by text.   python3 cmp4.py <control> <name> ...   (join2/e/<name>.json of ear4.sh)   x 100, minus the control, +- 1 SE; [near6 near9 fault7 utmos]"""
import sys, json, os, numpy as np
E = '/home/user/wt-diff-dl/join2/e/'; K = 'ear near6 near9 fault7 utmos'.split()
def load(n):
    o = {}
    for p, v in json.load(open(f'{E}{n}.json')).items(): o.setdefault(os.path.basename(p)[:-4], []).append([v[k] * 100 for k in K])
    assert all(len(v) == 4 for v in o.values()), n; return {i: np.mean(v, 0) for i, v in o.items()}
if __name__ == '__main__':
    B = load(sys.argv[1]); G = dict(all=list(B)); V = [i for i in B if i.startswith('bdl')]; G.update(dict(V=V, M=[i for i in B if i not in V]) if 0 < len(V) < len(B) else {})
    for n in sys.argv[1:]:
        A = load(n); o = '%-8s' % n
        for g, I in G.items(): a = np.array([A[i] for i in I]); d = a - np.array([B[i] for i in I]); o += ' | %s %5.1f %+5.1f +- %.1f (%d of %d lower)' % (g, a[:, 0].mean(), d[:, 0].mean(), d[:, 0].std(ddof=1) / len(I) ** .5, (d[:, 0] < 0).sum(), len(I)) + (' [%s]' % ' '.join('%+.0f' % v for v in d.mean(0)[1:]) if g == 'all' else '')
        print(o)
