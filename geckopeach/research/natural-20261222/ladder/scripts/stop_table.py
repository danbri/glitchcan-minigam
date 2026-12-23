"""Tables from stop.json: python3 -I stop_table.py <stop.json> [engine names]"""
import json, sys
import numpy as np
R = json.load(open(sys.argv[1])); E = (sys.argv[2] if len(sys.argv) > 2 else 'eng').split(','); MEN = ['bdl', 'rms', 'aew', 'jmk']; rng = np.random.default_rng(0)
K = ['vow', 'clos', 'dF1', 'dF2', 'dF3', 'rel_lev', 'rel_lo', 'rel_hi', 'rel_cog', 'floor']
sel = lambda s, p, f=lambda r: True: [r for r in R if r['s'] == s and r['p'] == p and f(r)]
OB = lambda r: r['np'] in 'T D S SH CH F TH HH K B G P DH JH V Z'.split()
print('median (SE of the median, bootstrap)'); print('| | stop | n |', ' | '.join(K), '|'); print('|' + '---|' * (3 + len(K)))
def med(v): v = np.array(v); b = [np.median(rng.choice(v, len(v))) for _ in range(300)]; return '%.3g (%.2g)' % (np.median(v), np.std(b))
for p in 'PTK':
    for s in MEN + E:
        x = sel(s, p, OB); print(f'| {s} | /{p.lower()}/ | {len(x)} |', ' | '.join(med([r[k] for r in x]) for k in K), '|')
# LDA /p/ against /t/
TR = lambda r: [r['dF1'], r['dF2'], r['dF3']] + r['C']; RL = lambda r: [r['rel_lev'], r['rel_lo'], r['rel_hi'], r['rel_cog'] / 1000]; BO = lambda r: TR(r) + RL(r)
def lda(X, y, lam=.1):
    m, s = X.mean(0), X.std(0) + 1e-9; Z = (X - m) / s; a, b = Z[y == 1].mean(0), Z[y == 0].mean(0); S = np.cov(np.vstack([Z[y == 1] - a, Z[y == 0] - b]).T); S = (1 - lam) * S + lam * np.eye(len(S)); w = np.linalg.solve(S, a - b); c = -w @ (a + b) / 2; return lambda Q: ((Q - m) / s) @ w + c
print('\n/p/ against /t/, linear classifier trained on the men; per cent called /p/ (n)'); print('| features | man, tested on the man left out: /p/ | /t/ | ' + ' | '.join(f'{e}: /p/ | {e}: /t/' for e in E) + ' |'); print('|' + '---|' * (3 + 2 * len(E)))
for nm, F in (('formant and spectrum change into the closure', TR), ('release', RL), ('both', BO)):
    D = lambda ss: (np.array([F(r) for s in ss for p in 'PT' for r in sel(s, p, OB)]), np.array([p == 'P' for s in ss for p in 'PT' for r in sel(s, p, OB)]).astype(int))
    P, T = [], []
    for m in MEN: X, y = D([s for s in MEN if s != m]); g = lda(X, y); X, y = D([m]); q = g(X) > 0; P += list(q[y == 1]); T += list(q[y == 0])
    X, y = D(MEN); g = lda(X, y); o = []
    for e in E: X, y = D([e]); q = g(X); o += [f'{100 * np.mean(q[y == 1] > 0):.0f} ({(y == 1).sum()})', f'{100 * np.mean(q[y == 0] > 0):.0f} ({(y == 0).sum()})']
    print(f'| {nm} | {100 * np.mean(P):.0f} ({len(P)}) | {100 * np.mean(T):.0f} ({len(T)}) | ' + ' | '.join(o) + ' |')
print('\ndifference between /p/ and /t/ in the same units, men (mean of four) and engine: d-prime of each feature')
for k in K:
    dp = lambda s: (np.mean([r[k] for r in sel(s, 'P', OB)]) - np.mean([r[k] for r in sel(s, 'T', OB)])) / np.sqrt((np.var([r[k] for r in sel(s, 'P', OB)]) + np.var([r[k] for r in sel(s, 'T', OB)])) / 2)
    print(k, 'men', ' '.join('%+.2f' % dp(s) for s in MEN), '| engine', ' '.join('%+.2f' % dp(s) for s in E))
print('\ntokens of the engine and of the men with "ship"'); [print(r['s'], r['i'], r['w'], r['n'], {k: round(r[k], 1) for k in K}) for r in R if 'ship' in r['w'] or r['w'] == 'trip']
