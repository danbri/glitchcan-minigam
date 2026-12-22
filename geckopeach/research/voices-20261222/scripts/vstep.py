"""One joint step from the random design of vdesign.py.  python3 vstep.py <voice> <LAM> <woman,boy,girl>  -> ../dir-<voice>-<LAM>.json, ../map-<voice>.json
Regression of the word costs as in loss-20261221/scripts/wmap.py: a pair gives for each word y = (cost(+) - cost(-)) / 2 (nats;
CLEAN x clean + (1 - CLEAN) x telephone), and a knob enters only the words that it changes. Changes against that work: y is
cut at +-2 nats (heavy tails), the ridge is small (estimator-test.py, on the man's old design), and the designs of all voices are used
together (pool.py: a common slope and an own part). Newton step with one curvature per touched word; LAM: nats per character for one
UTMOS22 point.   python3 vstep.py make <voice> <LAM:scale[:parts],...>   -> ../line-<voice>.json (values = start + scale x u x step)"""
import glob, json, os, sys
import numpy as np
import common as c, vdesign as v
CLASS = {'LATERAL_KNOBS.at': 'L', 'LATERAL_KNOBS.len': 'L', **{'CONS_KNOBS.' + k: 'P B T D K G CH JH DX' for k in ('burstGain', 'burstLp', 'srcFront')}, 'CONS_KNOBS.fricGain': 'P B T D K G CH JH F V TH DH S Z SH ZH DX',
         'CONS_KNOBS.teethArea': 'T D CH JH S Z SH ZH DX', 'CONS_KNOBS.fillTau': 'P B T D K G CH JH F V TH DH S Z SH ZH DX', 'CONS_KNOBS.outsideGain': 'P B F V', 'CONS_KNOBS.aspGain': 'P T K CH HH F TH S SH', 'CONS_KNOBS.nasalGain': 'M N NG', 'OMEGA.velum': 'M N NG'}

def load(voice):
    D = v.load(voice); K = list(D['steps']); S = c.SETS['design']; C = {}
    for f in glob.glob(os.path.join(c.WORK, 'cache-d*.jsonl')):
        for l in open(f):
            try: r = json.loads(l)
            except ValueError: continue
            C[r['k']] = r['v']
    act = []
    for i, t in enumerate(S):
        n = len(c.ctc_text(t).split('|')); ph = D['phones'][i]; M = np.zeros((n, len(K)))
        for q, k in enumerate(K):
            m = D['map'][k][i]
            if k in CLASS and len(ph) == n: M[:, q] = [any(p in CLASS[k].split() for p in w) for w in ph]
            else: M[:, q] = 1 if m == '*' or len(m) != n else [int(x) for x in m]
        act.append(M)
    P = [json.loads(l) for f in sorted(glob.glob(os.path.join(c.WORK, 'pairs-%s-*.jsonl' % voice))) for l in open(f)]
    one = np.array([None in t for t in D['steps'].values()])
    w = lambda f: c.CLEAN * np.array(C[f + '|w2v2-base|clean|w'][2]) + (1 - c.CLEAN) * np.array(C[f + '|w2v2-base|tel|w'][2])
    X, y, e, g, uX, uy, ue, ui = [], [], [], [], [], [], [], []
    for p in P:
        if not all(f + '|utmos22' in C for f in p['f']): continue
        s = v.signs(p['r'], p['i'], len(K)) * v.A * np.where(one, 0.5, 1); a, b = (w(f) for f in p['f']); A = act[p['i']]
        X.append(A * s); y.append((a - b) / 2); e.append((a + b) / 2); g += [p['i']] * len(a)
        a, b = (C[f + '|utmos22'] for f in p['f']); uX.append(s * (A.sum(0) > 0)); uy.append((a - b) / 2); ue.append((a + b) / 2); ui.append(p['i'])
    R = c.lossrun.Runner('t', voice); base = [R.eval(D['start'], t, v.MS, v.seed(0, i))[1] for i, t in enumerate(S)]
    b0 = [c.CLEAN * np.array(r['w2v2-base|clean|w'][2]) + (1 - c.CLEAN) * np.array(r['w2v2-base|tel|w'][2]) for r in base]
    return dict(D=D, K=K, X=np.vstack(X), y=np.concatenate(y), e=np.concatenate(e), g=np.array(g), uX=np.array(uX), uy=np.array(uy), ue=np.array(ue), ui=np.array(ui),
                na=sum(A.sum(0) for A in act), chars=sum(len(c.ctc_text(t)) for t in S), b0=b0, u0=np.array([r['utmos22'] for r in base]), n=len(P))

def settings(voice, lam, scales, parts='abcd', name='J'):
    U = json.load(open(os.path.join(c.D, 'dir-%s-%s.json' % (voice, lam)))); T, st = U['steps'], U['start']; o = {}
    for s in scales:
        k2 = dict(st)
        for k, u in U['u'].items():
            if c.part(k) not in parts: continue
            x, a, b, lo, hi = T[k]; q = float(np.clip(s * u, -1.5, 1.5)); h = (b - x) if q > 0 and b is not None else (x - a) if q < 0 and a is not None else 0
            if abs(q * h) > 1e-9: k2[k] = round(float(np.clip(x + q * h, lo, hi)), 6)
        o['%s%g' % (name, s)] = k2
    return o

if __name__ == '__main__':
    if sys.argv[1] == 'make':
        voice = sys.argv[2]; o = {'start': json.load(open(os.path.join(c.D, 'start-%s.json' % voice)))}
        for x in sys.argv[3].split(','):
            l, q, *p = x.split(':'); o.update(settings(voice, l, [float(q)], p[0] if p else 'abcd', 'L%s-%s' % (l, (p[0] + '-') if p else '')))
        json.dump(o, open(os.path.join(c.D, 'line-%s.json' % voice), 'w'), indent=0); print({k: len(x) for k, x in o.items()}); sys.exit()
    voice, LAM = sys.argv[1], float(sys.argv[2])
    d = load(voice); K, na, ch = d['K'], np.maximum(d['na'], 1), d['chars']
    import pool
    vs = sys.argv[3].split(','); PK, o = pool.stack(vs); use = vs + ['man']; pna = np.maximum(sum(o[x]['na'] for x in vs) / len(vs), 1); W = pna / pna.mean(); one = np.ones(len(PK)); all_ = lambda g: np.ones(len(g), bool)
    ix = [PK.index(k) for k in K]; b = pool.solve(pool.grams(o, all_), W, 100, 10)[voice][ix]; ub = pool.solve(pool.grams(o, all_, True), one, 30, 10)[voice][ix]
    hs = pool.held(o, voice, use, W, 100, 10); us = pool.held(o, voice, use, one, 30, 10, True)
    base = []; p = 0
    while p < len(d['g']): i = d['g'][p]; base.append(d['b0'][i]); p += len(d['b0'][i])
    base = np.concatenate(base); s2 = (d['X'] ** 2).sum(1); de = d['e'] - base; cv = 2 * (np.clip(de, -4, 4) * s2).sum() / (s2 ** 2).sum()
    u2 = (d['uX'] ** 2).sum(1); du = d['ue'] - d['u0'][d['ui']]; cu = -2 * (du * u2).sum() / (u2 ** 2).sum()
    print('%s: %d pairs, %d words, %d knobs; at the design points loss %+.4f nats per character, UTMOS22 %+.3f' % (voice, d['n'], len(d['y']), len(K), de.mean() * na.max() / ch, du.mean()))
    print('held-out slope along the fitted direction, share of the prediction and z: loss %.2f (%.1f), UTMOS22 %.2f (%.1f); curvature %.4f, %.5f' % (*hs[:2], *us[:2], cv, cu))
    b, ub = b * max(hs[0], 0), ub * max(us[0], 0)  # the held-out shares shrink the slopes, so scale 1 is about the best step
    G, Hh = b * na / ch, cv * na / ch; u = -(G - LAM * ub) / (Hh + LAM * cu)
    print('scale 1: rms %.2f steps, max %.2f; largest: %s' % (np.sqrt((u ** 2).mean()), abs(u).max(), ', '.join('%s %+.2f' % (K[j].replace('_KNOBS', ''), u[j]) for j in np.argsort(-abs(u) * np.sqrt(na))[:16])))
    for q in 'abcd':
        m = np.array([c.part(k) == q for k in K]); print('   part %s: %d knobs, rms step %.2f, predicted loss %+.4f, UTMOS22 %+.3f' % (q, m.sum(), np.sqrt((u[m] ** 2).mean()), (G * u)[m].sum() + (Hh * u * u)[m].sum() / 2, (ub * u - cu * u * u / 2)[m].sum()))
    json.dump({'voice': voice, 'LAM': LAM, 'start': d['D']['start'], 'steps': d['D']['steps'], 'u': dict(zip(K, u.round(4).tolist()))}, open(os.path.join(c.D, 'dir-%s-%s.json' % (voice, sys.argv[2])), 'w'), indent=0)
    json.dump({'pairs': d['n'], 'held': {'loss': hs, 'utmos22': us}, 'curvature': [cv, cu], 'knobs': {k: {'loss': round(float(G[q]), 6), 'utmos22': round(float(ub[q]), 6), 'words': int(d['na'][q])} for q, k in enumerate(K)}}, open(os.path.join(c.D, 'map-%s.json' % voice), 'w'), indent=0, default=float)
