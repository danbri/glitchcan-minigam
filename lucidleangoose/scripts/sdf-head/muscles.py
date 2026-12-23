"""How the numbers of the analytic head change with each face muscle: python3 scripts/sdf-head/muscles.py <target folder> <head.json> <out.json> [rounds] [only these]
For each of the 25 muscles (left one alone at full activation) and for the open jaw: the parts go with the skin of the mesh, then least squares from there.
The list 'moves' holds the change of the flat list of field.py with two uneven sides: { muscle: [[place, change], ...] }. The right muscle is the mirror image.
The edges of the lids are not in it: they follow the turn of the lids (lids.up, lids.low of 'turn'), and the lip edges are measured on the mesh."""
import copy, json, sys, numpy as np
from scipy.spatial import cKDTree
from common import *
from fit import *
from field import FE, FC
def lips(T, pose):
    q = T.pose(pose); full = lambda ids: np.polynomial.polynomial.polyfit(q[ids][:, 2] / 25, q[ids][:, 1], 6, rcond=1e-5); return np.concatenate([full(T.info['lipU']), full(T.info['lipL'])])
def places(H):
    """Where the numbers of each place in space start in the flat list: (start, mirrored, kind)."""
    out = []; o = 0; d = H.data
    for s in d['shapes']:
        n = 9 if s['t'] == 'e' else 8; two = s['s'] == 'pair'
        for w in range(1 + two):
            a = o + (n + 1 if w else 0); fix = s['s'] == 'one'; out.append((a, w, fix)); 
            if s['t'] == 'c': out.append((a + 3, w, fix))
        o += n + 1 + (n if two else 0)
    for s in d['bumps']:
        two = s['s'] == 'pair'
        for w in range(1 + two): out.append((o + 10 * w, w, s['s'] == 'one'))
        o += 10 * (1 + two)
    return out, o
def carry(H, x, T, pose):
    """The middles of the parts go with the skin near them."""
    p, q = T.pose('rest'), T.pose(pose); ok = np.isin(np.arange(T.n), T.tri[(T.part[T.tri] == 0).all(1)]); p, q = p[ok], q[ok]; k = cKDTree(p); x = x.copy(); where, _ = places(H)
    for a, w, fix in where:
        if fix: continue
        c = x[a:a + 3].copy(); c[2] *= -1 if w else 1; d, i = k.query(c, 40); g = np.exp(-((d - d[0]) / 6) ** 2) * np.exp(-(d[0] / 25) ** 2); m = (g[:, None] * (q - p)[i]).sum(0) / max(g.sum(), 1e-9) * np.exp(-(d[0] / 25) ** 2); m[2] *= -1 if w else 1; x[a:a + 3] += m
    return x
def fixed(H):
    """Shapes of the neck do not move with the face."""
    out = np.zeros(len(H.x), bool)
    for o, (key, i) in enumerate(H.name): out[o] = (key[0] in ('shapes', 'bumps') and H.data[key[0]][key[1]]['s'] == 'one') or key[0].startswith('lids') or (key[0] == 'shapes' and (key[2] == 'k' or H.data['shapes'][key[1]].get('g') == 'ear'))
    return out
def mirror(H):
    """The flat list of the mirror image: (place, sign) for each number."""
    n = len(H.x); to, sign = np.arange(n), np.ones(n); at = {}; [at.setdefault(k, o) for o, (k, i) in enumerate(H.name)]
    for o, (key, i) in enumerate(H.name):
        if key[0] in ('shapes', 'bumps') and key[2] != 'k':
            s = H.data[key[0]][key[1]]; m = 9 if key[0] == 'bumps' or s['t'] == 'e' else 8
            if s['s'] == 'pair': to[o] = at[(key[0], key[1], 'w' if key[2] == 'v' else 'v')] + i
            elif i < m: sign[o] = (FE if m == 9 else FC)[i]
        elif key[0] == 'mouth' and i in (1, 3, 5, 8, 10, 12): sign[o] = -1
    return to, sign
def posed(H, x0, data, pose, jaw=True):
    """The numbers of the head in a pose: what the browser does (analytic-head-data.js). pose: { q: force of each muscle [left, right], open, eyes }."""
    x = x0.copy(); to, sign = mirror(H); at = {k: o for o, k in enumerate(H.name)}; M = data['moves']
    def add(name, amount, flip=False):
        for i, v in M.get(name, []): x[to[i] if flip else i] += amount * v * (sign[i] if flip else 1)
    for m, (l, r) in pose['q'].items():
        f = data['full'].get(m, 0)
        if f: add(m, l / f); add(m, r / f, True)
    if jaw: add('jaw', pose['open']); add('jaw2', pose['open'] ** 2)
    t = data['turn']
    for side, l in ((1, 'lids'), (0, 'lids2')):
        e = pose['eyes'][side]; o = at[((l, 'up'), 0)]; x[o:o + 14] += (e['up'] - t['rest'][0]) * np.array(t['up']) + (e['low'] - t['rest'][1]) * np.array(t['low'])
    for c in data.get('poses', []):
        w = near(c, pose, data['full'])
        if w > 0:
            for i, v in c['moves']: x[i] += w * v
    return seal(x, at[(('mouth',), 0)])
def near(c, pose, full):
    """How near a pose is to the expression of a correction: 1 there, 0 at rest."""
    d, s = ((pose['open'] - c['open']) / .45) ** 2, (c['open'] / .45) ** 2
    for m, f in full.items():
        for i in (0, 1): a = pose['q'].get(m, [0, 0])[i] / f if f else 0; b = c['at'].get(m, [0, 0])[i]; d += (a - b) ** 2; s += b * b
    return max(0, 1 - d / s) ** 3
def seal(x, m):
    """Closed lips: the same rule as seal in analytic-head-data.js."""
    z = np.arange(-9, 10) / 12; P = np.polynomial.polynomial.polyval; gap = (P(z, x[m:m + 7]) - P(z, x[m + 7:m + 14])).max(); s = np.clip((gap + 1.5) / 2, 0, 1); more = (1 - s * s * (3 - 2 * s)) * max(0, gap + 9) / 2; x[m] -= more; x[m + 7] += more; return x
if __name__ == '__main__':
    T = Target(sys.argv[1]); data = json.load(open(sys.argv[2])); rounds = int(sys.argv[4]) if len(sys.argv) > 4 else 6; only = sys.argv[5].split(',') if len(sys.argv) > 5 else None; moves = data.get('moves', {}); data.pop('moves', None); H = Field(copy.deepcopy(data), uneven=True); x0 = H.x.copy(); lock = fixed(H); at = {k: i for i, k in enumerate(H.name)}
    # The edges of the lids: turn of the lids against the numbers of the curves, over all poses with an open eye.
    rowsUp, L = [], []; s = np.linspace(-.72, .955, 60)
    for k in T.info['poses']:
        O = opening(T, k); e = T.info['poses'][k]['eyes'][1]
        if O is None or len(O) < 60: continue
        rowsUp.append([e['up'], e['low'], 1]); L.append(np.concatenate([np.polynomial.polynomial.polyfit(O[:, 0], O[:, c], 6) for c in (1, 2)]))
    B, *_ = np.linalg.lstsq(np.array(rowsUp), np.array(L), rcond=None); r = T.info['poses']['rest']['eyes'][1]; turn = dict(rest=[r['up'], r['low']], up=[round(float(v), 4) for v in B[0]], low=[round(float(v), 4) for v in B[1]]); print('lids: rest', turn['rest'], 'poses', len(L), 'error rad', np.abs((np.array(rowsUp) @ B - np.array(L)) @ np.kron(np.eye(2), np.vander(s, 7, increasing=True).T)).max().round(3), "turns", np.ptp(np.array(rowsUp), 0).round(2))
    data['turn'] = turn; data['moves'] = moves; data['full'] = {m: round(T.info['poses']['m:' + m]['q'][m][0], 4) for m in T.info['muscles'] if m in T.info['poses']['m:' + m]['q']}
    lip0 = lips(T, 'rest'); mouth = at[(('mouth',), 0)]; got = {}; face = 'face (without ears, scalp, neck)'; isLid = np.array([k[0][0].startswith('lids') for k in H.name])
    for name in [*['m:' + m for m in data['full']], 'jaw25', 'jaw45']:
        if only and name.split(':')[-1] not in only: continue
        P = T.info['poses'][name]; jaw = name.startswith('jaw'); start = posed(H, x0, data, P, False) if not jaw else posed(H, x0, dict(data, moves={}), P); start[~isLid] = x0[~isLid]; H.x = start.copy(); x = carry(H, start, T, name); x[lock & ~isLid] = x0[lock & ~isLid]; x[mouth:mouth + 14] += lips(T, name) - lip0
        move = np.linalg.norm(T.pose(name) - T.pose('rest'), axis=1).max(); H.build(x); before = report(H, T, name, 12000)[face]
        if move > .3 and rounds:
            stay = np.full(len(x), .02); stay[mouth:mouth + 14] = 5; stay[lock] = 1e6; H.x = x.copy(); solve(H, rows(T, name, 5000, 1), rounds, x.copy(), stay, log=lambda *a, **k: None); x = H.x.copy()
        after = report(H, T, name, 12000)[face]; d = x - x0; d[lock] = 0; got[name] = d; big = np.abs(d) / H.unit > .05; pick = lambda d: [[int(i), round(float(d[i]), 3)] for i in np.nonzero(big)[0]]
        if not jaw: moves[name[2:]] = pick(d)
        elif name == 'jaw45' and 'jaw25' in got: a, b = T.info['poses']['jaw25']['open'], P['open']; big |= np.abs(got['jaw25']) / H.unit > .05; B = (d / b - got['jaw25'] / a) / (b - a); moves['jaw'] = pick(got['jaw25'] / a - B * a); moves['jaw2'] = pick(B)
        print('%-20s moves %5.1f mm  carried %.2f  fitted %.2f  worst %.2f  numbers %d' % (name, move, before['mean'], after['mean'], after['worst'], big.sum()), flush=True); json.dump(data, open(sys.argv[3], 'w'), separators=(',', ':'))
    print('expressions, all from the list of moves:')
    for name in ['rest', 'relaxed', 'jaw10', *[k for k in T.info['poses'] if k.startswith('x:')]]: H.build(posed(H, x0, data, T.info['poses'][name])); r = report(H, T, name, 12000); print('%-24s' % name, ' '.join('%s %.2f/%.1f' % (k.split(' ')[0], r[k]['mean'], r[k]['worst']) for k in ('eyes', 'nose', 'mouth', 'cheeks', 'jaw', 'brow', face)), flush=True)
