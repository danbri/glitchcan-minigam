"""r with the reader of the same sentence: new less old form, sentence by sentence.   python3 paired.py <readers .pkl> <ours .pkl> <bias.pkl or -> <old,new> ..."""
import pickle, sys, numpy as np; from compare import rows
b = lambda f: pickle.load(open(f, 'rb')); bias = None if sys.argv[3] == '-' else b(sys.argv[3]); A = rows(b(sys.argv[1]), bias); H = b(sys.argv[2])
for p in sys.argv[4:]:
    o, n = [rows([r for r in H if r['reader'] == x], bias if 'plan' not in sys.argv[2] and 'htp' not in sys.argv[2] else None) for x in p.split(',')]; d = []; a = []
    for k in A:
        if k in o and k in n and len({len(A[k]['L']), len(o[k]['L']), len(n[k]['L'])}) == 1: m = A[k]['m']; c = lambda q: np.corrcoef(A[k]['L'][m], q[k]['L'][m])[0, 1]; a.append((c(o), c(n)))
    a = np.array(a); d = a[:, 1] - a[:, 0]; print(p, len(a), 'sentences: r', a.mean(0).round(3), 'change %+.3f +- %.3f, better in %.0f %%' % (d.mean(), d.std() / len(d) ** .5, 100 * (d > 0).mean()))
