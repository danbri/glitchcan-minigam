"""Step 4: one joint step from the random-design map.   python3 step.py <outdir>
Posterior mean slope of each knob (ridge regression; the ridge = noise variance / slope variance, chosen by 5-fold
cross-validation over sentences), so a slope that is only noise is shrunk to nearly 0. Curvature: one mean value for all
knobs per word touched, from the rise of the loss at the design points (all knobs +-A steps) over the present setting; the
steps have about equal audibility, which is what makes one value usable. Newton step in steps: u = -slope / curvature.
Directions: L = the loss alone, U = UTMOS22 alone, B = loss - LAM x UTMOS22. Prints the predicted gains and writes
dir.json {name: {knob: u}} (u in steps; line.py scales, clips and tests it)."""
import json, os, sys
import numpy as np
import lossrun, rdesign, wmap
LAM = 0.3  # nats per character for one UTMOS22 point

def cv(X, y, g, lams, k=5, seed=0):
    sid = np.random.default_rng(seed).permutation(np.unique(g)); out = []
    for lam in lams:
        e = t = 0
        for f in range(k):
            m = np.isin(g, sid[f::k]); G = X[~m].T @ X[~m] + lam * np.eye(X.shape[1])
            b = np.linalg.solve(G, X[~m].T @ y[~m]); e += ((y[m] - X[m] @ b) ** 2).sum(); t += (y[m] ** 2).sum()
        out.append(1 - e / t)
    return np.array(out)

if __name__ == '__main__':
    D = wmap.load(); K = D['K']; act = D['n_act']; ch = D['chars']
    lams = 10.0 ** np.arange(0, 5.1, 0.5)
    r = cv(D['X'], D['y'], D['g'], lams); q = int(r.argmax())
    print('loss, word rows: cross-validated R^2 by ridge', dict(zip(['%.0f' % l for l in lams], r.round(4))))
    ru = cv(D['uX'], D['uy'], D['ui'], lams); qu = int(ru.argmax())
    print('UTMOS22: cross-validated R^2 by ridge', dict(zip(['%.0f' % l for l in lams], ru.round(4))))
    ridge = lambda X, y, lam: np.linalg.solve(X.T @ X + lam * np.eye(X.shape[1]), X.T @ y)
    b = ridge(D['X'], D['y'], lams[q]); ub = ridge(D['uX'], D['uy'], lams[qu])
    # curvature per active word and step^2: word cost at the design points minus the present one
    C, g0 = D['C'], {}
    R = lossrun.Runner('line')
    import sets
    for i in rdesign.SENT:
        v = R.eval({}, sets.S150[i], ['w2v2-base|clean|w', 'w2v2-base|tel|w', 'utmos22'])[1]
        g0[i] = ((np.array(v['w2v2-base|clean|w'][2]) + np.array(v['w2v2-base|tel|w'][2])) / 2, v['utmos22'])
    n = len(D['S']); base = np.empty(n); p = 0
    while p < n:
        i = D['g'][p]; m = len(g0[i][0]); base[p:p + m] = g0[i][0]; p += m
    s2 = ((D['X'] != 0) * D['X'] ** 2).sum(1)
    d = D['e'] - base
    c = 2 * (d * s2).sum() / (s2 ** 2).sum()
    print('loss at the design points: +%.3f nats per word (%.3f per character); curvature %.4f nats per word touched per step^2' % (d.mean(), d.mean() * 786 / ch, c))
    us = (D['uX'] ** 2).sum(1); u0 = np.array([g0[i][1] for i in D['ui']])
    U = [json.loads(l) for f in ('pairs-0.jsonl', 'pairs-1.jsonl') for l in open(os.path.join(lossrun.WORK, f))]
    um = np.array([np.mean([C[f + '|utmos22'] for f in p['f']]) for p in U if p['A'] == 0.4 and all(f + '|utmos22' in C for f in p['f'])])
    cu = 2 * ((u0 - um) * us).sum() / (us ** 2).sum()
    print('UTMOS22 at the design points: %.3f; curvature %.5f per step^2' % ((um - u0).mean(), -cu))
    G = b * act / ch; H = c * act / ch  # loss, nats per character
    out = {'L': -G / H, 'U': ub / cu, 'B': -(G - LAM * ub) / (H + LAM * cu)}
    for nm, u in out.items():
        print('%s: rms step %.2f, max %.2f; predicted loss change %+.4f, UTMOS22 %+.3f' % (nm, np.sqrt((u ** 2).mean()), abs(u).max(), (G * u + H * u * u / 2).sum(), (ub * u - cu * u * u / 2).sum()))
        print('   ', ', '.join('%s %+.2f' % (K[j].replace('_KNOBS', ''), u[j]) for j in np.argsort(-abs(u))[:14]))
    json.dump({nm: dict(zip(K, u.round(4).tolist())) for nm, u in out.items()}, open(os.path.join(sys.argv[1], 'dir.json'), 'w'), indent=0)
