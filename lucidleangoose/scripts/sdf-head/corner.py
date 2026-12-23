"""More small bumps in one region of a finished head, with its muscle moves kept: python3 scripts/sdf-head/corner.py <target folder> <in.json> <out.json> [bumps] [rounds]
Region: round the corners of the mouth. The new bumps move with the part 'mouth corner'. The places in the lists 'moves' and 'poses' are shifted, because the flat list grows. Run poses.py after it."""
import copy, json, sys, numpy as np
from common import *
from muscles import *
def near(P): w = np.abs(P[:, 2]); return (P[:, 0] > -8) & (P[:, 1] > -98) & (P[:, 1] < -44) & (w > 12) & (w < 48)
def shift(data, d, follow):
    """d: data with more bumps at the end of its list. The places in the lists of moves are shifted, and each new bump goes with the shape named in follow."""
    flat = lambda q: {k: o for o, k in enumerate(Field({k: v for k, v in q.items() if k not in ('moves', 'poses')}, True).name)}; old, new = flat(data), flat(d); back = {o: new[k] for k, o in old.items()}; first = len(data['bumps']); go = {}
    for b, n in enumerate(follow, first):
        i = next(i for i, s in enumerate(d['shapes']) if s['n'] == n); two = d['bumps'][b]['s'] == 'pair'
        for w in 'vw' if two else 'v':
            for j in range(3): go.setdefault(new[(('shapes', i, w if d['shapes'][i]['s'] == 'pair' else 'v'), j)], []).append(new[(('bumps', b, w), j)])
    def moved(l): q = [[back[i], v] for i, v in l]; return q + [[t, v] for i, v in q for t in go.get(i, [])]
    d['moves'] = {n: moved(l) for n, l in d['moves'].items()}
    for c in d.get('poses', []): c['moves'] = moved(c['moves'])
    return d
def grown(T, data, count):
    d = copy.deepcopy(data); bare = copy.deepcopy(d); [bare.pop(k, None) for k in ('moves', 'poses')]; H = Field(bare, True); old = {k: o for o, k in enumerate(H.name)}; P, N, W, r = cloud(T, 'rest', 40000, 5); m = near(P) & (P[:, 2] > 0) & (W > .1); P = P[m]; left = H(P); rng = np.random.default_rng(1); first = len(d['bumps']); k = cKDTree(P)
    for _ in range(count):
        best = None
        for s in (2.5, 3.5, 5., 8.):
            for c in rng.choice(len(P), 200, p=(q := np.abs(left) + 1e-9) / q.sum()):
                i = k.query_ball_point(P[c], 1.8 * s); g = np.exp(-((P[i] - P[c]) ** 2).sum(1) / s ** 2); a = (g * left[i]).sum() / (g * g).sum(); gain = a * a * (g * g).sum()
                if best is None or gain > best[0]: best = (gain, c, s, a)
        _, c, s, a = best; d['bumps'].append(dict(s='pair', v=[*map(float, P[c]), s, s, s, .01, .01, .01], a=float(-.7 * a))); left -= .7 * a * np.exp(-((P - P[c]) ** 2).sum(1) / s ** 2)
    return shift(data, d, ['mouth corner'] * count), first
if __name__ == '__main__':
    T = Target(sys.argv[1]); data = json.load(open(sys.argv[2])); d, first = grown(T, data, int(sys.argv[4]) if len(sys.argv) > 4 else 8); rest = copy.deepcopy(d); [rest.pop(k, None) for k in ('moves', 'poses')]; H = Field(rest); x0 = H.x.copy(); lock = H.dead | fixed(H); stay = np.full(len(x0), 1e6)
    for o, (k, i) in enumerate(H.name):
        if k[0] == 'bumps' and k[1] >= first: stay[o] = 3e-3
        elif k[0] == 'shapes' and rest['shapes'][k[1]]['n'] in ('mouth corner', 'upper lip', 'lower lip', 'muzzle'): stay[o] = .05
        elif k[0] == 'bumps' and near(np.array([rest['bumps'][k[1]]['v'][:3]]))[0]: stay[o] = .05
    stay[lock] = 1e6; D = [rows(T, 'rest', 9000, s) for s in (1, 2, 3)]; keep = [near(q[0][:, 0]) | (np.arange(len(q[0])) % 9 == 0) for q in D]; D = tuple(np.ascontiguousarray(np.concatenate([q[i][m] for q, m in zip(D, keep)])) for i in range(4)); print('before', report(H, T)['mouth'], 'rows', len(D[0]), 'free', (stay < 1e5).sum(), flush=True)
    solve(H, D, int(sys.argv[5]) if len(sys.argv) > 5 else 10, x0.copy(), stay, log=lambda *a, **k: None); R = report(H, T); print('after', R['mouth'], 'cheeks', R['cheeks']); new = H.write()
    for k in ('shapes', 'bumps', 'mouth', 'lids'): d[k] = new[k]
    json.dump(d, open(sys.argv[3], 'w'), separators=(',', ':'))
