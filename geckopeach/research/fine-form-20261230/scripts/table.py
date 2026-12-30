"""Tables of ../README.md.   python3 table.py forms <out.pkl of judge.py> <who,who> [json]      forms against `true`, paired, standard errors; shares of the four parts
                             python3 table.py source <out.pkl of real.py> [json]              numbers of the source: readers (middle, 10 to 90 %), teachers, ours"""
import json, math, os, pickle, sys; from itertools import combinations; import numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
KEYS = ('nisqa', 'utmos', 'near', 'cepstrum', 'mod25', 'depth_low', 'depth_mid', 'depth_high', 'depth_top', 'period', 'strength')
def shares(v):
    """v: {'tttt': [sentences], ...} -> loss of each part (size, phase, change, noise), [4, sentences]"""
    o = []
    for q in range(4):
        rest = [k for k in range(4) if k != q]; s = 0
        for m in range(4):
            for c in combinations(rest, m):
                n = lambda S: ''.join('o' if k in S else 't' for k in range(4)); s = s + math.factorial(m) * math.factorial(3 - m) / 24 * (v[n(set(c) | {q})] - v[n(set(c))])
        o.append(s)
    return np.array(o)
def forms(f, whos, out=None):
    O = pickle.load(open(f, 'rb')); J = {}
    for w in whos.split(','):
        T = O[w + '-true']; ids = sorted(i for i in T if all(i in o for n, o in O.items() if n.startswith(w + '-'))); J[w] = {}; print('\n' + w, len(ids), 'sentences; true:', ' '.join('%s %.2f' % (k, np.nanmean([T[i][k] for i in ids])) for k in KEYS))
        for n in [n[len(w) + 1:] for n in O if n.startswith(w + '-')]:
            if n == 'true': continue
            c = []; J[w][n] = {}
            for k in KEYS: d = np.array([O[w + '-' + n][i][k] - T[i][k] for i in ids if i in O[w + '-' + n]]); se = np.nanstd(d, ddof=1) / len(d) ** .5; J[w][n][k] = [round(float(np.nanmean(d)), 4), round(float(se), 4)]; c.append('%+.2f (%.1f)' % (np.nanmean(d), abs(np.nanmean(d)) / se))
            print('%-13s' % n, ' '.join('%13s' % q for q in c))
        L = [w + '-mix' + ''.join(q) if set(q) != {'t'} else w + '-true' for q in __import__('itertools').product('to', repeat=4)]
        if all(n in O for n in L):
            for k in KEYS[:6]:
                v = {(n[-4:] if 'mix' in n else 'tttt'): np.array([O[n][i][k] for i in ids]) for n in L}; s = shares(v); al = s.sum(0); J[w].setdefault('shares', {})[k] = [[round(float(q.mean()), 4), round(float(q.std(ddof=1) / len(q) ** .5), 4), round(float(q.mean() / al.mean()), 3)] for q in s]; print('share', k, 'all %+.3f' % al.mean(), ' '.join('%s %+.3f (%.1f) %3.0f %%' % (nm, q.mean(), abs(q.mean()) / (q.std(ddof=1) / len(q) ** .5), 100 * q.mean() / al.mean()) for nm, q in zip(('size', 'phase', 'change', 'noise'), s)))
    if out: json.dump(J, open(out, 'w'), indent=0)
def goals(f):
    """the numbers for the builders as a table in Markdown, from the json of source"""
    J = json.load(open(f)); O = J['others']; g = lambda v, d: ('%.' + str(d) + 'f') % v; print('| number | loudness, dB | women: middle (10 to 90 %) | woman8 | af_heart | men: middle (10 to 90 %) | man8 | folds8 | am_michael |\n|---|---|---|---|---|---|---|---|---|')
    for n, k, d in (('Change of the period, %', 'period', 2), ('Change of the strength, dB', 'strength', 2), ('Change of the form at 1 to 2 kHz, dB', 'form1', 2), ('Change of the form at 2 to 4 kHz, dB', 'form2', 2), *[(f'Noise over pulses, {b} kHz, dB', f'noise{q}', 1) for q, b in enumerate(('0.1 to 0.8', '0.8 to 1.5', '1.5 to 2.5', '2.5 to 3.5', '3.5 to 5', '5 to 7.2'))]):
        for q, (a, b) in enumerate((('-4', 'over -4'), ('-8', '-8 to -4'), ('-12', '-12 to -8'), ('-16', '-16 to -12'), ('-24', '-24 to -16'))):
            w, m = J['women'][f'{k} {a}'], J['men'][f'{k} {a}']; c = lambda x, r: g(O[x][f'{k} {a}'], d) if r[0] <= O[x][f'{k} {a}'] <= r[2] else '**' + g(O[x][f'{k} {a}'], d) + '**'; h = lambda r: f'{g(r[1], d)} ({g(r[0], d)} to {g(r[2], d)})'; print(f"| {'' if q else n} | {b} | {h(w)} | {c('woman8', w)} | {c('af_heart', w)} | {h(m)} | {c('man8', m)} | {c('folds8', m)} | {c('am_michael', m)} |")
def source(f, out=None):
    from real import table, mad; import source as S; O = pickle.load(open(f, 'rb')); P = {n: list(v.values()) for n, v in O.items() if n != 'libri'}; R = {}
    for i, r in O['libri'].items(): R.setdefault('L' + i.split('_')[0], []).append(r)
    for n in ('bdl', 'rms', 'slt', 'clb'):
        if n in P: R[n] = P[n]
    cat = lambda L, k: np.concatenate([r[k] for r in L]); BINS = ((-4, 99), (-8, -4), (-12, -8), (-16, -12), (-24, -16))
    def num(L):
        o = {}; l, hz, per, st, fo, no, nx, si, le = [cat(L, k) for k in ('loud', 'hz', 'period', 'strength', 'form', 'noise', 'next', 'since', 'left')]; o['hz'] = float(np.median(hz)); l = np.where(np.isfinite(l), l, -99)
        for a, b in BINS:
            m = (l >= a) & (l < b); t = f'{a}'; f = lambda q: float(q) if m.sum() >= 40 else np.nan
            o |= {f'period {t}': f(mad(per[m])), f'strength {t}': f(mad(st[m])), f'form1 {t}': f(mad(fo[m, 1])), f'form2 {t}': f(mad(fo[m, 2]))} | {f'noise{k} {t}': f(np.median(no[m, k])) for k in range(6)}
        m = l >= -10; w = lambda q, k: mad(q[k]) if k.sum() >= 40 else np.nan; st12 = 12 * np.log2(hz / o['hz'])
        o |= {'period low pitch': w(per, m & (st12 < -2)), 'period middle': w(per, m & (abs(st12) <= 2)), 'period high pitch': w(per, m & (st12 > 2)), 'strength low pitch': w(st, m & (st12 < -2)), 'strength middle': w(st, m & (abs(st12) <= 2)), 'strength high pitch': w(st, m & (st12 > 2))}
        for nm, k in (('start', si < .15), ('inside', (si > .3) & (le > .5)), ('end', le < .3)): o |= {f'period {nm}': w(per, k & (l > -24)), f'strength {nm}': w(st, k & (l > -24)), f'noise0 {nm}': float(np.median(no[k & (l > -24), 0])) if (k & (l > -24)).sum() >= 40 else np.nan, f'noise2 {nm}': float(np.median(no[k & (l > -24), 2])) if (k & (l > -24)).sum() >= 40 else np.nan}
        def lag(q):
            j = np.flatnonzero(nx[:-1] & nx[1:] & (l[:-1] > -12)); a, b = q[j], q[j + 1]; s = 4 * mad(q[l > -12]) + 1e-9; k = np.isfinite(a) & np.isfinite(b) & (abs(a) < s) & (abs(b) < s); return float(np.corrcoef(a[k], b[k])[0, 1]) if k.sum() > 60 else np.nan
        o |= {'period with the one before': lag(per), 'strength with the one before': lag(st)}; b = sum(r['beat'][0] for r in L), sum(r['beat'][1] for r in L); e = (b[0] / b[1]).astype(float); e = 10 * np.log10(e / e.mean(1, keepdims=True)); o |= {f'beat{k}': float(np.percentile(e[k], 95) - np.percentile(e[k], 5)) for k in range(6)} | {f'beat{k} loudest at': float(np.angle((10 ** (e[k] / 10) * np.exp(2j * np.pi * (np.arange(20) + .5) / 20)).sum()) / 2 / np.pi % 1) for k in range(6)}; o['curve'] = e.round(2).tolist(); return o
    N = {n: num(L) for n, L in R.items() if len(L) >= 3}; W = [n for n in N if N[n]['hz'] >= 160]; M = [n for n in N if N[n]['hz'] < 160]; Q = {n: num(L) for n, L in P.items() if n not in R}; print('women', len(W), 'men', len(M)); K = [k for k in next(iter(N.values())) if k != 'curve']; J = dict(women={}, men={}, others={n: q for n, q in Q.items()}, curves=dict(women=np.median([N[n]['curve'] for n in W], 0).round(2).tolist(), men=np.median([N[n]['curve'] for n in M], 0).round(2).tolist()), readers={n: {k: q[k] for k in K} for n, q in N.items()})
    print('%-30s %-24s %-24s ' % ('', 'women', 'men') + ' '.join('%11s' % n for n in Q))
    for k in K:
        t = []
        for nm, G in (('women', W), ('men', M)): v = [N[n][k] for n in G if np.isfinite(N[n][k])]; q = [float(z) for z in np.percentile(v, (10, 50, 90))] if len(v) > 4 else [np.nan] * 3; J[nm][k] = [round(z, 3) for z in q] + [len(v)]; t.append('%6.2f (%.2f to %.2f)' % (q[1], q[0], q[2]))
        print('%-30s %-24s %-24s ' % (k, *t) + ' '.join('%11.2f' % Q[n][k] for n in Q))
    if out: json.dump(json.loads(json.dumps(J, default=float).replace('NaN', 'null')), open(out, 'w'), indent=0)
if __name__ == '__main__': {'forms': forms, 'source': source, 'goals': goals}[sys.argv[1]](*sys.argv[2:])
