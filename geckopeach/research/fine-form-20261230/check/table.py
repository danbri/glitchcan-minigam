"""Tables of the check (../README.md, 11.6).   python3 table.py <judge.pkl> <dns.json> <m.pkl> [draws]"""
import json, os, pickle, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../scripts']; import numpy as np, real as R
J, D, M = pickle.load(open(sys.argv[1], 'rb')), json.load(open(sys.argv[2])), pickle.load(open(sys.argv[3], 'rb')); DRAWS = int(sys.argv[4]) if len(sys.argv) > 4 else 300
FORMS = ('now', 'physics', 'learned', 'noise', 'periods'); S = json.load(open(H + '/../data/source.json')); STEP = {'-4': (-4, 99), '-8': (-8, -4), '-12': (-12, -8), '-16': (-16, -12), '-24': (-24, -16)}; DEEP = ('cepstrum', 'depth_low', 'depth_mid', 'depth_high', 'depth_top')
id_ = lambda f: os.path.splitext(os.path.basename(f))[0]; m = {n: {id_(f): r for f, r in o.items() if r[0] and r[3]} for n, o in M.items()}
def own(Q): # numbers of one voice beside the 50 of the pulses
    h = np.concatenate([q[3]['hnr'] for q in Q]); t = np.concatenate([q[3]['tremble'] for q in Q]); return dict(hnr=np.median(h), rough=100 * (h < 5).mean(), tremble=np.sqrt(np.mean(np.clip(t, -80, 80) ** 2)) if len(t) else np.nan, **{k: np.nanmean([q[2][k] for q in Q]) for k in DEEP})
rd = {}; [rd.setdefault(i.split('_')[0], []).append(r) for i, r in m['readers'].items()]; rd = {w: (np.median(np.concatenate([q[0]['hz'] for q in Q])), own(Q)) for w, Q in rd.items() if len(Q) > 2}
for sex, G in (('woman', S['women']), ('man', S['men'])):
    X = [d for h, d in rd.values() if (h > 160) == (sex == 'woman')]; O = {k: np.nanquantile([d[k] for d in X], (.1, .5, .9)) for k in X[0]}; F = [f'{sex}-{f}' for f in FORMS]; I = sorted(set.intersection(*[set(m[f]) for f in F])); print(f'\n== {sex}: {len(I)} sentences, {len(X)} readers')
    V = {k: {f: np.array([J[f][i][k] for i in sorted(J[f])]) for f in F} for k in ('nisqa', 'utmos', 'near')} | {k: {f: np.array([D[f][i][n] for i in sorted(D[f])]) for f in F} for n, k in enumerate(('dns signal', 'dns whole', 'dns p808'))}
    for k, v in V.items(): print('%-11s now %.3f | ' % (k, v[F[0]].mean()) + ' | '.join('%s %+.3f (%.3f)' % (f.split('-')[1], (v[f] - v[F[0]]).mean(), (v[f] - v[F[0]]).std(ddof=1) / len(v[f]) ** .5) for f in F[1:]) + ' | learned - physics %+.3f (%.3f)' % ((q := v[F[2]] - v[F[1]]).mean(), q.std(ddof=1) / len(q) ** .5))
    def nums(f, ids):
        Q = [m[f][i] for i in ids]; T = {}
        for s, b in STEP.items(): t = R.table([q[0] for q in Q], *b); T |= {f'{k} {s}': t[k] for k in ('period', 'strength', 'form1', 'form2', *('noise%d' % n for n in range(6)))}
        return T, own(Q)
    def dist(T, o, only=None): z = [min(4, abs(v - G[k][1]) / ((G[k][2] - G[k][0]) / 2)) for k, v in T.items() if np.isfinite(v)]; y = [min(4, abs(o[k] - O[k][1]) / ((O[k][2] - O[k][0]) / 2)) for k in ('depth_low', 'depth_mid', 'depth_high', 'depth_top', 'hnr', 'tremble')]; return np.mean(z + y), np.mean(y)
    A = {f: nums(f, I) for f in F}
    for k in O: print('%-11s readers %.2f (%.2f to %.2f) | ' % (k, O[k][1], O[k][0], O[k][2]) + ' | '.join('%s %.2f' % (f.split('-')[1], A[f][1][k]) for f in F))
    for k in ('period', 'strength', 'noise0'): print('%-11s ' % k + ' | '.join('%s ' % f.split('-')[1] + ' '.join('%.2f%s' % (v := A[f][0][f'{k} {s}'], '' if G[f'{k} {s}'][0] <= v <= G[f'{k} {s}'][2] else '<' if v < G[f'{k} {s}'][0] else '>') for s in STEP) for f in F) + ' | readers ' + ' '.join('%.2f' % G[f'{k} {s}'][1] for s in STEP))
    print('inside of 50 ', ' | '.join('%s %d' % (f.split('-')[1], sum(G[k][0] <= v <= G[k][2] for k, v in A[f][0].items())) for f in F))
    r = np.random.default_rng(1); B = []
    for _ in range(DRAWS): ids = [I[k] for k in r.integers(0, len(I), len(I))]; B.append([dist(*nums(f, ids)) for f in F])
    B = np.array(B); a = np.array([dist(*A[f]) for f in F])
    for z, t in enumerate(('distance, all 56', 'distance, 6 of them: depths, hnr, tremble')): print(t, ' | '.join('%s %.2f' % (f.split('-')[1], a[n, z]) for n, f in enumerate(F)), '| learned - physics %+.2f (%+.2f to %+.2f)' % (a[2, z] - a[1, z], *np.percentile(B[:, 2, z] - B[:, 1, z], (5, 95))), '; physics - now (%+.2f to %+.2f)' % tuple(np.percentile(B[:, 1, z] - B[:, 0, z], (5, 95))), '; learned - now (%+.2f to %+.2f)' % tuple(np.percentile(B[:, 2, z] - B[:, 0, z], (5, 95))), '; periods - now (%+.2f to %+.2f)' % tuple(np.percentile(B[:, 4, z] - B[:, 0, z], (5, 95))), '; learned - periods (%+.2f to %+.2f)' % tuple(np.percentile(B[:, 2, z] - B[:, 4, z], (5, 95))), '; physics - periods (%+.2f to %+.2f)' % tuple(np.percentile(B[:, 1, z] - B[:, 4, z], (5, 95))))
    b = {f: np.mean([m[f][i][3]['bands'] for i in I], 0) for f in F}; print('level in the voiced frames, more than now, dB (0-3.5; 3.5-5.5; 5.5-7.5; 7.5-11 kHz):', ' | '.join('%s %s' % (f.split('-')[1], (b[f] - b[F[0]]).round(1)) for f in F[1:]))
