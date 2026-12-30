"""Is "our lengths are not like those of the readers" real, or an effect of the laying? Lengths of the sounds of a sentence (ln, less the mean) of each reader laid on our woman and on our man; ours from the score, not laid.
  python3 lengths.py <all.json> <who.json> <folder of readers> <our folder>
Prints r to the mean of the readers, and which sounds are too long or too short in our voices."""
import json, sys, numpy as np; from lay import *
f, who, rd, our = sys.argv[1:]; R = json.load(open(f)); W = json.load(open(who)); T = dict(F='airhigh', M='presenthigh')
ld = lambda d: np.log(np.maximum(d, .01)) - np.log(np.maximum(d, .01)).mean(); ids = sorted(R['airreal'])
for g in 'FM':
    o = 'M' if g == 'F' else 'F'; N = [n for n in R if n in W and W[n]['sex'] == g and W[n]['accent'] in ('American', 'Canadian')]; own = {n: {i: ld(R[n][i]['dur']) for i in ids if i in R[n]} for n in N}; oth = {}
    for n in N[:8]:
        for i in ids[::2]:
            if i not in R[n]: continue
            x, P = ours(f'{our}/{T[o]}', i); y, _ = read(f'{rd}/{n}/{i}.flac'); Q = lay(P, x, y)
            if good(Q, y): oth.setdefault(n, {})[i] = (ld([q['t1'] - q['t0'] for q in Q]), [q['p'] for q in Q])
    P = {i: ours(f'{our}/{T[g]}', i)[1] for i in ids}; me = {i: ld([q['t1'] - q['t0'] for q in P[i]]) for i in ids}; mean = lambda i, no=None: np.mean([own[n][i] for n in N if n != no and i in own[n] and len(own[n][i]) == len(me[i])], 0)
    r = lambda D, no=None, sub=None: np.mean([np.corrcoef(D[i], mean(i, no))[0, 1] for i in (sub or D) if len(D[i]) == len(me[i])]); same = {n: {i: v[0] for i, v in oth[n].items() if v[1] == [q['p'] for q in P[i]]} for n in oth}
    print(g, 'ours from the score %.2f; ours laid %.2f; readers laid on the same voice as the mean %.2f; the same readers laid on our other voice' % (r(me), r({i: ld(R[dict(F='airreal', M='presentreal')[g]][i]['dur']) for i in ids}), np.mean([r(own[n], n) for n in N])), {n: round(r(v, n), 2) for n, v in same.items() if len(v) > 3})
    D = {}
    for i in ids:
        m = mean(i); v = [k for k, q in enumerate(P[i]) if q['p'] in V]
        for k, q in enumerate(P[i]): D.setdefault('last vowel' if v and k == v[-1] else 'vowel in the last word or near it' if v and k in v[-3:-1] else 'other vowel ' + ('short' if m[k] < np.median(m[v]) else 'long') if q['p'] in V else 'first sound' if k == 0 else 'last sound' if k == len(P[i]) - 1 else q['p'], []).append(me[i][k] - m[k])
    print('  ours against the mean reader, %, with 5 or more:', {k: (round(100 * (np.exp(np.mean(v)) - 1)), len(v)) for k, v in sorted(D.items(), key=lambda a: -abs(np.mean(a[1]))) if len(v) >= 5})
