"""Step 3 report: the ranked knob map.  python3 map-report.py <outdir> [judge]
Per knob, over the map sentences (character-weighted, nats per character): s+ and s- = loss(plus) - loss(now) and
loss(minus) - loss(now); g = (s+ - s-)/2 per step (one-sided knobs: s of that side), curv = s+ + s-, best = the lower of s+
and s- (0 if both are worse). SE: 4000 paired bootstrap draws over sentences. Also the same slope for UTMOS22.
Writes map.json and map.md, and prints the reliability tests (split-half correlation, count of |z| > 2 against chance)."""
import glob, json, os, sys
import numpy as np
import lossrun, sets
from ctcloss import ctc_text

def load(judge='w2v2-base', conds=('clean', 'tel'), only=None):
    C = {}
    for f in glob.glob(os.path.join(lossrun.WORK, 'cache-*.jsonl')):
        for l in open(f):
            try: r = json.loads(l)
            except ValueError: continue
            C[r['k']] = r['v']
    T = json.load(open(os.path.join(lossrun.WORK, 'knobtable.json')))
    rows = [json.loads(l) for f in sorted(glob.glob(os.path.join(lossrun.WORK, 'map-*.jsonl'))) for l in open(f)]
    rows = [r for r in rows if only is None or r['i'] in only]
    order = {i: q for q, i in enumerate(sets.MAP)}
    rows.sort(key=lambda r: order[r['i']])
    L = lambda f: np.mean([C[f + '|%s|%s' % (judge, c)][0] for c in conds])
    U = lambda f: C.get(f + '|utmos22')
    ch = np.array([len(ctc_text(sets.S150[r['i']])) for r in rows], float)
    D = {}
    for k in T:
        a = np.full((len(rows), 2), 0.0); u = np.full((len(rows), 2), np.nan); live = 0
        for q, r in enumerate(rows):
            fs = r['d'].get(k, [None, None])
            b, ub = L(r['base']), U(r['base'])
            for s in (0, 1):
                f = fs[s]
                if f is None or f == r['base']:
                    if ub is not None: u[q, s] = 0
                    continue
                a[q, s] = L(f) - b; live += 1
                if ub is not None and U(f) is not None: u[q, s] = U(f) - ub
        D[k] = {'t': T[k], 'a': a, 'u': u[~np.isnan(u).any(1)], 'live': live}
    base = np.array([L(r['base']) for r in rows])
    return D, ch, base, rows

def stats(D, ch, B=4000):
    n = len(ch); ix = np.random.default_rng(0).integers(0, n, (B, n)); wb = ch[ix].sum(1)
    def m(x): return (x * ch).sum() / ch.sum(), ((x * ch)[ix].sum(1) / wb).std(ddof=1)
    out = {}
    for k, d in D.items():
        a = d['a']; v, lo_, hi_ = d['t'][:3]
        two = lo_ is not None and hi_ is not None
        gx = (a[:, 1] - a[:, 0]) / 2 if two else (a[:, 1] if hi_ is not None else -a[:, 0])
        g, sg = m(gx); c, sc = m(a[:, 0] + a[:, 1]) if two else (np.nan, np.nan)
        sm, sp = m(a[:, 0]), m(a[:, 1])
        o = {'value': v, 'minus': lo_, 'plus': hi_, 'range': d['t'][3:], 'live': d['live'], 'g': g, 'g_se': sg, 'z': g / sg if sg > 0 else 0.0, 'curv': c, 'curv_se': sc,
             's_minus': sm if lo_ is not None else None, 's_plus': sp if hi_ is not None else None}
        u = d['u']
        if len(u):
            ux = (u[:, 1] - u[:, 0]) / 2 if two else (u[:, 1] if hi_ is not None else -u[:, 0])
            o['u'] = float(ux.mean()); o['u_se'] = float(ux.std(ddof=1) / np.sqrt(len(ux))); o['uz'] = o['u'] / o['u_se'] if o['u_se'] > 0 else 0.0
        out[k] = o
    return out

if __name__ == '__main__':
    out = sys.argv[1]; judge = sys.argv[2] if len(sys.argv) > 2 else 'w2v2-base'
    D, ch, base, rows = load(judge)
    S = stats(D, ch)
    alive = [k for k in S if S[k]['live']]
    dead = [k for k in S if not S[k]['live']]
    n = len(ch)
    print(n, 'sentences; base loss %.4f; knobs %d, live %d' % ((base * ch).sum() / ch.sum(), len(S), len(alive)))
    z = np.array([S[k]['z'] for k in alive if S[k]['live'] >= 6])
    print('|z| > 2: %d of %d (%.1f %%; 5 %% by chance, a little more with a bootstrap SE); mean z^2 %.2f' % ((abs(z) > 2).sum(), len(z), 100 * (abs(z) > 2).mean(), (z ** 2).mean()))
    g = lambda ix: np.array([((D[k]['a'][ix, 1] - D[k]['a'][ix, 0]) * ch[ix]).sum() / ch[ix].sum() for k in alive])
    rs = []
    R = np.random.default_rng(1)
    for _ in range(200):
        p = R.permutation(n); rs.append(np.corrcoef(g(p[: n // 2]), g(p[n // 2:]))[0, 1])
    r = float(np.mean(rs)); print('split-half correlation of the slopes %.2f (sd over splits %.2f); full map reliability %.2f' % (r, np.std(rs), 2 * r / (1 + r)))
    r2 = [abs(S[k]['g']) for k in alive]
    alive.sort(key=lambda k: -abs(S[k]['g']))
    res = {'judge': judge, 'n': n, 'sentences': [r_['i'] for r_ in rows], 'base': float((base * ch).sum() / ch.sum()), 'split_half': r, 'dead': dead, 'knobs': S}
    json.dump(res, open(os.path.join(out, 'map-%s.json' % judge), 'w'), indent=0, default=float)
    L = ['| rank | knob | now | step | slope per + step (nats/char x 1000) | z | loss at - / + (x 1000) | curvature x 1000 | UTMOS22 slope x 1000 (z) |', '|---' * 9 + '|']
    for q, k in enumerate(alive, 1):
        s = S[k]; f = lambda t: '-' if t is None else '%+.1f +- %.1f' % (1000 * t[0], 1000 * t[1])
        st = (s['plus'] - s['value']) if s['plus'] is not None else s['value'] - s['minus']
        L.append('| %d | %s | %.4g | %.3g | %+.1f +- %.1f | %+.1f | %s / %s | %s | %s |' % (q, k, s['value'], st, 1000 * s['g'], 1000 * s['g_se'], s['z'], f(s['s_minus']), f(s['s_plus']),
                 '-' if np.isnan(s['curv']) else '%+.1f +- %.1f' % (1000 * s['curv'], 1000 * s['curv_se']), '%+.0f (%+.1f)' % (1000 * s['u'], s['uz']) if 'u' in s else '-'))
    open(os.path.join(out, 'map-%s.md' % judge), 'w').write('\n'.join(L) + '\n')
    print('\n'.join(L[:42]))
