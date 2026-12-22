"""One joint step from the random design of vdesign.py.  python3 vstep.py <voice> [LAM]  -> ../dir-<voice>.json, ../map-<voice>.json
Regression of the word costs as in loss-20261221/scripts/wmap.py: a pair gives for each word y = (cost(+) - cost(-)) / 2 (nats;
CLEAN x clean + (1 - CLEAN) x telephone), and a knob enters only the words that it changes. Two changes against that work, chosen on the
man's old design by cross-validation over sentences (estimator-test.py): y is cut at +-2 nats (heavy tails), and the ridge is small
(30, in proportion to the words that a knob touches). Newton step with one curvature per touched word; LAM: nats per character for one
UTMOS22 point.   python3 vstep.py make <voice> <scale,...> [parts]   -> ../line-<voice>.json (values = start + scale x u x step)"""
import glob, json, os, sys
import numpy as np
import common as c, vdesign as v
CLASS = {'LATERAL_KNOBS.at': 'L', 'LATERAL_KNOBS.len': 'L', **{'CONS_KNOBS.' + k: 'P B T D K G CH JH DX' for k in ('burstGain', 'burstLp', 'srcFront')}, 'CONS_KNOBS.fricGain': 'P B T D K G CH JH F V TH DH S Z SH ZH DX',
         'CONS_KNOBS.teethArea': 'T D CH JH S Z SH ZH DX', 'CONS_KNOBS.fillTau': 'P B T D K G CH JH F V TH DH S Z SH ZH DX', 'CONS_KNOBS.outsideGain': 'P B F V', 'CONS_KNOBS.aspGain': 'P T K CH HH F TH S SH', 'CONS_KNOBS.nasalGain': 'M N NG', 'OMEGA.velum': 'M N NG'}
RIDGE = 30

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

def ridge(X, y, w): return np.linalg.solve(X.T @ X + np.diag(w), X.T @ y)
def held(X, y, yf, g, w, norm, reps=4):
    """Prediction for the sentences that are not in the fit: (share of the predicted change that is real, z over sentences)."""
    S = np.unique(g); pr, pn = np.zeros(len(y)), np.zeros(len(y))
    for r in range(reps):
        sid = np.random.default_rng(r).permutation(S)
        for f in range(5):
            m = np.isin(g, sid[f::5]); b = ridge(X[~m], yf[~m], w); q = X[m] @ b; pr[m] += q / reps; pn[m] += q / np.sqrt((b ** 2 * norm).sum()) / reps
    q = np.array([(pn[g == s] * y[g == s]).sum() for s in S]); return (pr * y).sum() / (pr ** 2).sum(), q.mean() / (q.std(ddof=1) / len(q) ** 0.5)

def settings(voice, scales, parts='abcd', name='J'):
    U = json.load(open(os.path.join(c.D, 'dir-%s.json' % voice))); T, st = U['steps'], U['start']; o = {}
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
        voice = sys.argv[2]; sc = [float(x) for x in sys.argv[3].split(',')]; U = json.load(open(os.path.join(c.D, 'dir-%s.json' % voice))); o = {'start': U['start'], **settings(voice, sc)}
        for p in sys.argv[4:]: o.update(settings(voice, [1.0], p, p))
        json.dump(o, open(os.path.join(c.D, 'line-%s.json' % voice), 'w'), indent=0); print({k: len(x) for k, x in o.items()}); sys.exit()
    voice = sys.argv[1]; LAM = float(sys.argv[2]) if len(sys.argv) > 2 else 0.1
    d = load(voice); K, na, ch = d['K'], np.maximum(d['na'], 1), d['chars']; yc = np.clip(d['y'], -2, 2); w = RIDGE * na / na.mean()
    b = ridge(d['X'], yc, w); hs = held(d['X'], d['y'], yc, d['g'], w, na)
    uw = 10 * np.ones(len(K)); ub = ridge(d['uX'], d['uy'], uw); us = held(d['uX'], d['uy'], d['uy'], d['ui'], uw, np.ones(len(K)))
    base = []; p = 0
    while p < len(d['g']): i = d['g'][p]; base.append(d['b0'][i]); p += len(d['b0'][i])
    base = np.concatenate(base); s2 = (d['X'] ** 2).sum(1); de = d['e'] - base; cv = 2 * (np.clip(de, -4, 4) * s2).sum() / (s2 ** 2).sum()
    u2 = (d['uX'] ** 2).sum(1); du = d['ue'] - d['u0'][d['ui']]; cu = -2 * (du * u2).sum() / (u2 ** 2).sum()
    print('%s: %d pairs, %d words, %d knobs; at the design points loss %+.4f nats per character, UTMOS22 %+.3f' % (voice, d['n'], len(d['y']), len(K), de.mean() * na.max() / ch, du.mean()))
    print('held-out slope along the fitted direction, share of the prediction and z: loss %.2f (%.1f), UTMOS22 %.2f (%.1f); curvature %.4f, %.5f' % (*hs, *us, cv, cu))
    b, ub = b * max(hs[0], 0), ub * max(us[0], 0)  # the held-out shares shrink the slopes, so scale 1 is about the best step
    G, Hh = b * na / ch, cv * na / ch; u = -(G - LAM * ub) / (Hh + LAM * cu)
    print('scale 1: rms %.2f steps, max %.2f; largest: %s' % (np.sqrt((u ** 2).mean()), abs(u).max(), ', '.join('%s %+.2f' % (K[j].replace('_KNOBS', ''), u[j]) for j in np.argsort(-abs(u) * np.sqrt(na))[:16])))
    for q in 'abcd':
        m = np.array([c.part(k) == q for k in K]); print('   part %s: %d knobs, rms step %.2f, predicted loss %+.4f, UTMOS22 %+.3f' % (q, m.sum(), np.sqrt((u[m] ** 2).mean()), (G * u)[m].sum() + (Hh * u * u)[m].sum() / 2, (ub * u - cu * u * u / 2)[m].sum()))
    json.dump({'voice': voice, 'LAM': LAM, 'start': d['D']['start'], 'steps': d['D']['steps'], 'u': dict(zip(K, u.round(4).tolist()))}, open(os.path.join(c.D, 'dir-%s.json' % voice), 'w'), indent=0)
    json.dump({'pairs': d['n'], 'held': {'loss': hs, 'utmos22': us}, 'curvature': [cv, cu], 'knobs': {k: {'loss': round(float(G[q]), 6), 'utmos22': round(float(ub[q]), 6), 'words': int(d['na'][q])} for q, k in enumerate(K)}}, open(os.path.join(c.D, 'map-%s.json' % voice), 'w'), indent=0, default=float)
