"""How many kinds of ends?   python3 cv.py <corpus.pkl> <man.pkl>     Clusters of the ends (questions and commas), their share for each kind of text, and R2 of the four pitch values for speakers not seen, when the cluster is known."""
from mel import *
import train as TR, time
C, M = load(*sys.argv[1:3]); r2 = lambda Y, W, q: np.round(1 - ((Y - q) ** 2 * W).sum(0) / ((Y - (Y * W).sum(0) / W.sum(0)) ** 2 * W).sum(0), 3); t = time.time()
tr = [o for o in C if not o['held']]; te = [o for o in C if o['held']]; E = [(k, len(o['y']), tail(o, a, n, b)) for o in tr + M for k, a, n, b in parts(o) if k != '.']; print(len(tr), len(te), len(E))
hp = dict(h=32, ep=40, wd=.05, p=.3, B=512)
for K in [int(v) for v in sys.argv[3:]] or (0, 4, 5, 6, 8):
    c = kmeans(np.array([e[2] for e in E]), K) if K else None
    if K:
        print(np.round(c[:, [0, 1, 3, 5, 7, 9]], 1).tolist()); a = assign(c, np.array([e[2] for e in E]))
        for k in KINDS[1:]: i = [j for j, e in enumerate(E) if e[0] == k]; print('   %-5s %4d' % (k, len(i)), np.round(np.bincount(a[i], minlength=K) / len(i), 2))
    w = TR.fit(*rows(tr + M, c), seed=0, **hp); o = []
    for kd in ('.', 'yn', 'wh', 'say'): X, Y, W = rows([o for o in te if o['kind'] == kd], c); o.append(kd + ' ' + str(r2(Y, W, np.asarray(TR.fwd(w, X)))))
    print('K', K, '  '.join(o), '%.0f s' % (time.time() - t), flush=True)
