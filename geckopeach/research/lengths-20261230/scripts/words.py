"""How much does a reader lengthen a whole word more or less than the network says (by the meaning, or by chance), and is the word then higher too? The length of a word needs only its two outer borders.
  python3 words.py <net.pkl> <bias.pkl> <sex.json> <readers .pkl,...> <ours .pkl> <folder with name/id.json: the true times>"""
import json, pickle, sys, os, tempfile, numpy as np; from train import table, run; from base import jnp; from compare import places
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
def look(R, sex, N, bias):
    T = table(R, bias, tempfile.mkdtemp()); z = (T['speed'] - N['mean'])[T['i']] / .2; g = np.array([sex(q['reader']) == 'F' for q in T['S']])[T['i']] * 1.; f = np.log(.08) + .5 * run(N['w'], np.c_[T['X'], z, g].astype(np.float32), T['i'])[:, 0]; j = 0; out = {}
    for r, o in zip(R, places(R)):
        k = 0; hz = r['hz10']; p = np.array([(lambda h: 12 * np.log2(np.median(h[h > 0]) / 100) if (h > 0).sum() > 1 else np.nan)(hz[max(0, int(a * 100)):int(b * 100) + 1]) for a, b in r['b']])
        for s in o['S']:
            n = len(s['p']); d = np.exp(T['y'][j:j + n]); e = np.exp(f[j:j + n]); w = np.array(s['w']); fu = np.array(s['func']); la = np.array(s['last']); v = np.isin(s['p'], list(V)); ac = np.array(s['ac']) * v; h = p[k:k + n]; t = np.arange(n); m = np.isfinite(h) & v; h = h - np.polyval(np.polyfit(t[m], h[m], 1), t) if m.sum() > 5 else h * np.nan; j += n; k += n
            if n < 12: continue
            q = [(np.log(d[w == x].sum() / e[w == x].sum()), fu[w == x][0], (lambda c: c[0] if len(c) else np.nan)(h[(w == x) & (ac == 1)]), x) for x in np.unique(w) if not la[w == x].any()]
            if len(q) > 3: q = np.array(q, float); q[:, 0] -= q[:, 0].mean(); out.setdefault(r['reader'], []).append(q)
    return {n: np.concatenate(v) for n, v in out.items()}, out
if __name__ == '__main__':
    N = pickle.load(open(sys.argv[1], 'rb')); N['w'] = {k: jnp.asarray(v) for k, v in N['w'].items()}; bias = pickle.load(open(sys.argv[2], 'rb')); S = json.load(open(sys.argv[3])); R = [r for f in sys.argv[4].split(',') for r in pickle.load(open(f, 'rb'))]; A, P = look(R, S.get, N, bias); no = {0: [], 1: []}
    for r in pickle.load(open(sys.argv[5], 'rb')):
        t = json.load(open(f'{sys.argv[6]}/{r["reader"]}/{r["id"]}.json')); w = np.array([q['w'] for q in t]); la = np.array([q['last'] for q in t])
        for x in np.unique(w):
            q = np.flatnonzero(w == x)
            if not la[q].any(): no[t[q[0]]['func']].append(np.log((r['b'][q[-1]][1] - r['b'][q[0]][0]) / (t[q[-1]]['t1'] - t[q[0]]['t0'])))
    no = {k: float(np.std(v)) for k, v in no.items()}; print('error of the tool for one word (our voice): content', round(no[0], 3), 'small', round(no[1], 3))
    for g in 'FM':
        v = [x for n, x in A.items() if S.get(n) == g and len(x) > 25]; c = lambda x: (lambda q: np.corrcoef(q[:, 0], q[:, 2])[0, 1])(x[(x[:, 1] == 0) & np.isfinite(x[:, 2])]); sd = [[x[x[:, 1] == k, 0].std() for x in v] for k in (0, 1)]; f = lambda a, k: round(float(max(0, a ** 2 - no[k] ** 2) ** .5), 3)
        print(f'{g}: {len(v)} readers; word against the network, SD of ln: content words {np.quantile(sd[0], [.05, .5, .95]).round(3)}, small words {np.quantile(sd[1], [.05, .5, .95]).round(3)}; without the error of the tool, middle reader: {f(np.median(sd[0]), 0)}, {f(np.median(sd[1]), 1)}; longer words are higher: r {np.median([c(x) for x in v]):.2f}')
    a = np.concatenate([np.c_[q[:-1, 0], q[1:, 0]] for v in P.values() for q in v]); print('a word and the next one: r', np.corrcoef(a.T)[0, 1].round(3))
