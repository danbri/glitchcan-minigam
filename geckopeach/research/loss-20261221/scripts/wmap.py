"""Step 3 report, word level: the slopes of all knobs from the random design with LOCAL losses.
  python3 wmap.py <outdir> [--quiet]
Each pair (rdesign.py) gives, per word of the sentence, y = (cost(+s) - cost(-s)) / 2 in nats (ctcloss.py: best-path cost of
the word, mean of w2v2-base clean and telephone). A knob enters the regression of a word only when it changes that word's
part of the score (wordmap.mjs) or, for some render-time knobs, when the word has the phones it acts on (CLASS). So a knob
that acts in 1 word of 6 does not collect the noise of the other 5. Least squares over all knobs at once; SE by the
sandwich with the sentence as the cluster. Slopes are given for the mean loss of the 100 screen sentences, nats per
character per step. UTMOS22 is a sentence score: regressed on the sentence level (active share > 0)."""
import json, os, sys
import numpy as np
import lossrun, sets, rdesign
from ctcloss import ctc_text
import importlib.util
sp = importlib.util.spec_from_file_location('rr', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rmap-report.py'))
rr = importlib.util.module_from_spec(sp); sp.loader.exec_module(rr)
CLASS = {'LATERAL_KNOBS.at': 'L', 'LATERAL_KNOBS.len': 'L', 'CONS_KNOBS.burstGain': 'P B T D K G CH JH', 'CONS_KNOBS.burstLp': 'P B T D K G CH JH', 'CONS_KNOBS.srcFront': 'P B T D K G CH JH',
         'CONS_KNOBS.fricGain': 'P B T D K G CH JH F V TH DH S Z SH ZH', 'CONS_KNOBS.teethArea': 'T D CH JH S Z SH ZH', 'CONS_KNOBS.fillTau': 'P B T D K G CH JH F V TH DH S Z SH ZH',
         'CONS_KNOBS.outsideGain': 'P B F V', 'CONS_KNOBS.aspGain': 'P T K CH HH F TH S SH', 'CONS_KNOBS.nasalGain': 'M N NG', 'OMEGA.velum': 'M N NG', 'ACOUSTIC.noseViscous': 'M N NG'}

def load(A=0.4, C=None):
    C = C or rr.cache(); T = rdesign.knobs(); K = list(T); W = lossrun.WORK
    wm = json.load(open(os.path.join(W, 'wordmap.json'))); sc = {s['i']: s for s in json.load(open(os.path.join(W, 'screen.json')))}
    ph = json.load(open(os.path.join(W, 'phones.json')))
    act = {}
    for i, s in sc.items():
        n = s['words']; M = np.zeros((n, len(K)))
        for q, k in enumerate(K):
            m = wm[k][str(i)]
            M[:, q] = [any(p in CLASS[k].split() for p in w) for w in ph[str(i)]] if k in CLASS and len(ph[str(i)]) == n else 1 if m == '*' else [int(c) for c in m]
        act[i] = M
    import glob
    P = [json.loads(l) for f in sorted(glob.glob(os.path.join(W, 'pairs-*.jsonl'))) for l in open(f)]
    P = [p for p in P if p['A'] == A and all(f + '|utmos22' in C for f in p['f'])]
    one = np.array([t[1] is None or t[2] is None for t in T.values()])
    X, y, g, e, S, us, ui, ue = [], [], [], [], [], [], [], []
    w = lambda f: (np.array(C[f + '|w2v2-base|clean|w'][2]) + np.array(C[f + '|w2v2-base|tel|w'][2])) / 2
    for p in P:
        s = rdesign.signs(p['r'], p['i'], len(K)) * A * np.where(one, 0.5, 1)
        us.append(s * (act[p['i']].sum(0) > 0)); ui.append(p['i'])
        a, b = (C[f + '|utmos22'] for f in p['f']); ue.append((a - b) / 2)
        if p['r'] < 100: continue  # the first rounds have no word costs
        a, b = w(p['f'][0]), w(p['f'][1])
        X.append(act[p['i']] * s); y.append((a - b) / 2); e.append((a + b) / 2); g += [p['i']] * len(a); S.append(act[p['i']])
    chars = sum(len(ctc_text(s['text'])) for s in sc.values())
    n_act = sum(act[i].sum(0) for i in act)
    return dict(T=T, K=K, X=np.vstack(X), y=np.concatenate(y), e=np.concatenate(e), S=np.vstack(S), g=np.array(g), chars=chars, n_act=n_act, act=act, uX=np.array(us), uy=np.array(ue), ui=np.array(ui), C=C)

def slopes(D, rows=None):
    m = np.ones(len(D['y']), bool) if rows is None else rows
    b, se, _ = rr.fit(D['X'][m], D['y'][m], D['g'][m], ridge=1e-3)
    return b, se

if __name__ == '__main__':
    D = load(); K, T = D['K'], D['T']
    b, se = slopes(D); z = b / se; f = D['n_act'] / D['chars']
    ub, use, _ = rr.fit(D['uX'], D['uy'], D['ui'], ridge=1e-3); uz = ub / use
    print('%d word rows, %d pairs, %d sentences, %d knobs; pairs for UTMOS22 %d' % (len(D['y']), len(D['y']) and len(set(zip(D['g'], np.cumsum(np.r_[1, np.diff(D['g']) != 0])))), len(set(D['g'])), len(K), len(D['uy'])))
    def rel(fun, sid, ids, n=30):
        G = np.random.default_rng(2); r = []
        for _ in range(n):
            h = G.permutation(sid)[: len(sid) // 2]; m = np.isin(ids, h); r.append(np.corrcoef(fun(m), fun(~m))[0, 1])
        return float(np.mean(r))
    sid = np.unique(D['g'])
    r1 = rel(lambda m: slopes(D, m)[0] * np.sqrt(D['n_act']), sid, D['g'])
    r2 = rel(lambda m: np.linalg.solve(D['uX'][m].T @ D['uX'][m] + 1.0 * np.eye(len(K)), D['uX'][m].T @ D['uy'][m]), sid, D['ui'])
    for nm, zz, r in (('loss', z, r1), ('UTMOS22', uz, r2)):
        print('%s: mean z^2 %.2f; |z| > 2: %d, > 3: %d of %d (chance about %d, %d); split-half r %.2f, whole %.2f' % (nm, (zz ** 2).mean(), (abs(zz) > 2).sum(), (abs(zz) > 3).sum(), len(zz), round(.0455 * len(zz)), round(.0027 * len(zz)), r, 2 * r / (1 + r)))
    res = {k: {'value': T[k][0], 'minus': T[k][1], 'plus': T[k][2], 'range': T[k][3:], 'share': float(D['n_act'][q] / 786), 'g': b[q] * f[q], 'g_se': se[q] * f[q], 'z': z[q], 'bw': b[q], 'bw_se': se[q], 'u': ub[q], 'u_se': use[q], 'uz': uz[q]} for q, k in enumerate(K)}
    json.dump({'pairs_words': int(len(D['y'])), 'pairs_utmos': len(D['uy']), 'split_half': {'loss': r1, 'utmos22': r2}, 'knobs': res}, open(os.path.join(sys.argv[1], 'wmap.json'), 'w'), indent=0, default=float)
    L = ['| rank | knob | now | one step | words touched | loss slope x 1000 | z | UTMOS22 slope x 1000 | z |', '|---' * 9 + '|']
    for q, k in enumerate(sorted(K, key=lambda k: -abs(res[k]['z'])), 1):
        s = res[k]; st = (s['plus'] - s['value']) if s['plus'] is not None else s['value'] - s['minus']
        L.append('| %d | %s | %.4g | %.3g | %.0f %% | %+.1f +- %.1f | %+.1f | %+.1f +- %.1f | %+.1f |' % (q, k, s['value'], st, 100 * s['share'], 1000 * s['g'], 1000 * s['g_se'], s['z'], 1000 * s['u'], 1000 * s['u_se'], s['uz']))
    open(os.path.join(sys.argv[1], 'wmap.md'), 'w').write('\n'.join(L) + '\n')
    n = int(os.environ.get('TOP', 30)); print('\n'.join(L[:n + 2])); print('\nby UTMOS22')
    for k in sorted(K, key=lambda k: -abs(res[k]['uz']))[:n]: print('  %-32s now %.4g step %.3g UTMOS22 %+.1f (z %+.1f)  loss %+.1f (z %+.1f)' % (k, res[k]['value'], (res[k]['plus'] or 0) - res[k]['value'] if res[k]['plus'] is not None else -1, 1000 * res[k]['u'], res[k]['uz'], 1000 * res[k]['g'], res[k]['z']))
