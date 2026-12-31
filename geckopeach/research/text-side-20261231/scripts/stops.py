"""The stops P T K B D G CH JH: when the mouth opens and how hard it was shut, in the teacher's sound, and a table of them for the page.
  python3 stops.py compare <in.json of inputs.py + stops.py> <say.pkl> <table.json or page data file with `releases`> ...    errors of tables against the teacher's sound, her lengths
  python3 stops.py table <out.json> <rows.json of parts.py pics> ...  or  <say.pkl> ...      a table as mdata.table()
Rows and table: ../../natural-20261222/speakers/mdata.py."""
import json, os, pickle, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../natural-20261222/speakers', H + '/../../text-20261229/scripts']
import numpy as np
from mdata import rels, table; from feat import inputs, segments, level
def closed(d, dur, x): idx, flt = inputs(d, dur, 1.5)[:2]; return dict(x=level(np.asarray(x, float)), al=segments(d, dur), flt=flt, idx=idx)
def guess(T, p, k, L):
    """as stopsOf() of geckospeach.js: open after t0 (s), depth"""
    q = T[p].get(k) or T[p][k[1]]; return min(max(q[1] + q[2] * L, .012), max(.012, L - .002)), q[0]
def read(f): J = json.load(open(f)); return J.get('releases', J)
if __name__ == '__main__' and sys.argv[1] == 'compare':
    D = pickle.load(open(sys.argv[3], 'rb')); ids = [i for i in json.load(open(sys.argv[2])) if i in D]; R = [r for i in ids for r in rels(closed(D[i], len(D[i]['x']) / 16000, D[i]['x']))[1]]
    for f in sys.argv[4:]:
        T = read(f); E, A, B = {}, [], []
        for p, k, ok, L, a, h in R: o, z = guess(T, p, k, L); q = E.setdefault(p, []); q.append((1e3 * (o - a), z - h, h >= 6, z >= 6))
        V = np.array(sum(E.values(), [])); b = V[(V[:, 2] > 0) & (V[:, 3] > 0)]; print(f.split('/')[-1], 'stops', len(V), 'time ms: mean %+.1f, middle |error| %.1f, over 10 ms %.0f %%' % (b[:, 0].mean(), np.median(np.abs(b[:, 0])), 100 * np.mean(np.abs(b[:, 0]) > 10)), '; depth dB: mean %+.1f, |error| %.1f' % (V[:, 1].mean(), np.abs(V[:, 1]).mean()), '; opens in hers %.0f %%, in ours %.0f %%' % (100 * V[:, 2].mean(), 100 * V[:, 3].mean()))
        for p, v in sorted(E.items()): v = np.array(v); b = v[(v[:, 2] > 0) & (v[:, 3] > 0)]; print('  %-3s n %3d time %+6.1f |%4.1f| depth %+5.1f' % (p, len(v), b[:, 0].mean() if len(b) else 0, np.median(np.abs(b[:, 0])) if len(b) else 0, v[:, 1].mean()))
elif __name__ == '__main__':
    R = []
    for f in sys.argv[3:]:
        if f.endswith('.json'): R += [tuple(r) for r in json.load(open(f))]
        else:
            for d in pickle.load(open(f, 'rb')).values(): R += rels(closed(d, len(d['x']) / 16000, d['x']))[1]
    json.dump(table(R), open(sys.argv[2], 'w'), separators=(',', ':')); print(len(R), 'stops ->', sys.argv[2])
