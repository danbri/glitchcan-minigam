"""How much chance? Only on the readers for choosing.   python3 choose.py <net.pkl> <table prefix> <out.json> T,T1,N,mode ...     [SEEDS=3]      ../README.md, log of 07:57 UTC
One line for each way: measures outside the range (women + men, mean of the seeds), likeness with the reader, questions that go up, statements that end over their mean"""
import contextlib, io, json, os, pickle, sys; from draw import *; from measures import Of, table; from tables import Table
net, D, out = pickle.load(open(sys.argv[1], 'rb')), Data(sys.argv[2]), sys.argv[3]; O = Of(D.T); J = json.load(open(out)) if os.path.exists(out) else {}
for a in sys.argv[4:]:
    T, T1, N, mode = a.split(','); r = []
    for s in range(int(os.environ.get('SEEDS', 3))):
        y = D.T.same(melodies(net, D, float(T), float(T1), False, s, int(N), mode)); 
        with contextlib.redirect_stdout(io.StringIO()): R = table(O, dict(n=y), None)
        bad = [k for k, v in R.items() if isinstance(v, dict) and 'likeness with' not in k and not v['range'][0] <= v['n'] <= v['range'][4]]; near = sum(1 for k, v in R.items() if isinstance(v, dict) and 'likeness with' not in k and not v['range'][1] <= v['n'] <= v['range'][3])
        r.append(dict(outside=len(bad), quarter=near, bad=bad, like=[R[g + ' likeness with the reader (r)']['n'] for g in 'FM'], **{k + g: R[f'{g} {t} n'][3] for g in 'FM' for k, t in (('yn', 'yes or no'), ('wh', 'question word'))}, over=[R[g + ' statement: ends over the mean, %']['n'] for g in 'FM'], tune=[R[g + ' tune of one statement like another (r)']['n'] for g in 'FM']))
    J[a] = r; m = lambda f: np.mean([f(q) for q in r], 0); print(f"{a:18s} outside {m(lambda q: q['outside']):.1f}, outside the middle half {m(lambda q: q['quarter']):.1f}; likeness {m(lambda q: q['like']).round(3)}; yes-no go up {100 * m(lambda q: q['ynF']):.0f} {100 * m(lambda q: q['ynM']):.0f} %, question words {100 * m(lambda q: q['whF']):.0f} {100 * m(lambda q: q['whM']):.0f} %; end over the mean {m(lambda q: q['over']).round(1)} %; tunes alike {m(lambda q: q['tune']).round(2)}; {sorted({b for q in r for b in q['bad']})}", flush=True); json.dump(J, open(out, 'w'), indent=0, default=float)
