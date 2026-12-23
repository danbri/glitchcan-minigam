"""The finished outfit in other poses, as the page moves it (bones and weights of outfit.json): python3 check.py <work folder> <pose,pose>. Before: ways.mjs <folder> <mesh.json> pose-reach,... Tells for each garment how much of it is inside the body, how deep,
and how much of the shirt is inside the jeans where both can be seen. A place between two parts of the body that press is not counted: there is no room for cloth. Fails when a garment shows more than LIMIT of its points inside."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import drape
from drape import way, sample_all, boots, over
from weights import EDGE, raised, shaped
from scipy.spatial import cKDTree
LIMIT, DEEP = .02, 3.   # share of the points that are more than DEEP mm inside
def load(W):
    a = json.load(open(W + '/outfit.json')); n = a['n']; r = lambda k, w: np.array(a[k], float).reshape(n, w); return dict(n=n, pos=r('pos', 3), nor=r('nor', 3), b=r('bone', 6).astype(int), w=r('wt', 6), shape=r('shape', 9).reshape(n, 3, 3), lift=np.array(a['lift']), part=np.array(a['part']), piece=np.array(a['piece']), d=np.array(a['d']), T=np.array(a['index']).reshape(-1, 3), garment=np.array(a['garment']), tail=np.array(a['tail']), free=np.array(a['free']), uv=r('uv', 2))
def posed(a, M):
    x = raised(a['pos'], np.maximum(a['lift'], 0), M) + shaped(a['pos'], a['shape'], M, np.where(a['lift'] < 0, 2, (a['part'] >= 10) | (a['pos'][:, 1] < EDGE)).astype(int)); w = a['w']/a['w'].sum(1)[:, None]; A = np.einsum('nk,nkij->nij', w, M[a['b']]); return np.einsum('nij,nj->ni', A[:, :, :3], x) + 1000*A[:, :, 3], np.einsum('nij,nj->ni', A[:, :, :3], a['nor'])
def tail_at(t, x, z): m = len(t); u = (np.arctan2(z, x)/np.pi + 1)*m/2 - .5 + m; i = np.floor(u).astype(int); f = u - i; return t[i % m]*(1 - f) + t[(i + 1) % m]*f
def check(W, names, out=None):
    drape.W = W; a = load(W); shirt = np.isin(a['part'], [7, 8]); jeans = a['part'] == 10; sleeve = shirt & np.isin(a['piece'], [3, 4]); main = shirt & ~sleeve; seen = ~(jeans & (a['pos'][:, 1] > tail_at(a['tail'], a['pos'][:, 0], a['pos'][:, 2]) + 110)); worst = 0; lip = a['free'] < .4
    print('%-10s %s' % ('pose', '  '.join('%-24s' % k for k in ('body of the shirt', 'sleeves', 'jeans that are drawn', 'shirt inside the jeans'))))
    for name in names:
        M, lo, tr, ar = way('pose-' + name, 0); p, nor = posed(a, M); row = []; hi = lo + 5*(np.array(tr.shape) - 1); ok = ((p > lo) & (p < hi)).all(1); t, r = sample_all(tr, lo, p), sample_all(ar, lo, p)
        for q, d, other in ((main, t, r), (sleeve, r, t), (jeans & seen, t, np.full(a['n'], 99.))):
            free = q & ok & ~lip & (other > 4); bad = free & (d < -DEEP); share = bad.sum()/max(1, q.sum()); row.append('%4.1f %% %5.1f mm          ' % (100*share, max(0, -d[free].min()))); worst = max(worst, share)
            if out is not None: out[name] = out.get(name, np.zeros(a['n'])) + bad
        J = np.where(jeans)[0]; low = main & (a['pos'][:, 1] < 1000) & ~lip; k = cKDTree(p[J]).query(p[low]); g = J[k[1]]; d = ((p[low] - p[g])*nor[g]).sum(1); near = k[0] < 25; side = np.abs(a['pos'][g, 1] - 1048) > 12; share = (near & side & (d < -DEEP)).mean(); row.append('%4.1f %% %5.1f mm' % (100*share, max(0, -d[near & side].min()) if (near & side).any() else 0)); worst = max(worst, share); print('%-10s %s' % (name, '  '.join(row)), flush=True)
        if out is not None: b = np.zeros(a['n']); b[np.where(low)[0][near & side & (d < -DEEP)]] = 2; out[name] += b
    return worst
if __name__ == '__main__': sys.exit(int(check(sys.argv[1], sys.argv[2].split(',')) > LIMIT))
