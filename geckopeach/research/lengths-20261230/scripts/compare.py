"""Lengths of our voices against readers who say the same sentences.   python3 compare.py <sex.json {reader: F or M}> <out.json> <readers.pkl,...> <ours.pkl,...> <woman's names, e.g. woman8,af_heart> <man's names>
Each length counts against the mean of its sentence (ln, without the last syllable before a pause). One value for each reader; ours: the same sentences. * = outside 5 to 95 % of the readers, + = outside 25 to 75 %. `pair`: ours less the reader, middle over the readers; `side`: share of readers on this side.
BIAS = file of bias.py: then ours are the plans of heard.py with PLAN=1."""
import json, os, pickle, subprocess, sys, tempfile, numpy as np, warnings; warnings.simplefilter('ignore'); H = os.path.dirname(os.path.abspath(__file__))
def places(R, inputs=None, net=()):
    d = tempfile.mkdtemp(); open(d + '/i', 'w').writelines(json.dumps(dict(id=r['id'], reader=r['reader'], phrases=r['phrases'], quiet=r['quiet'])) + '\n' for r in R); subprocess.run(['node', H + '/places.mjs', d + '/i', d + '/o', inputs or '-', *net], check=True); return json.load(open(d + '/o'))
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
def rows(R, bias=None):
    """one dict of arrays for each sentence with 8 sounds or more. bias (bias.py): the constant error of the aligner is taken away"""
    O = {}; j = 0; t = tempfile.mkdtemp(); PL = places(R, t + '/x' if bias else None); C = np.fromfile(t + '/x', np.float32).reshape(-1, len(bias['c'])) @ bias['c'] + bias['k'] if bias else None
    for r, o in zip(R, PL):
        k = 0
        for z, s in enumerate(o['S']):
            n = len(s['p']); b = np.asarray(r['b'][k:k + n], float); k += n; L = np.log(np.maximum(.01, b[:, 1] - b[:, 0])) - (C[j:j + n] if bias else 0); j += n; q = {a: np.array(s[a]) for a in ('p', 'w', 's', 'r', 'st', 'ac', 'last', 'func', 'end', 'kind', 'usual')}; m = q['last'] == 0
            if n < 8 or m.sum() < 6 or np.exp(L.max()) > .8: continue
            pau = np.array(s['pauses']); quiet = np.array((r['quiet'] + [0.])[q['w'][0]:q['w'][-1] + 1]); T = b[-1, 1] - b[0, 0] - (quiet * (quiet >= .1))[:-1].sum(); O[r['id'], z] = dict(q, L=L - L[m].mean(), raw=L, res=(L - q['usual']) - (L - q['usual'])[m].mean(), m=m, speed=np.log(n / T), pauses=pau, id=r['id'])
    return O
def measures(S):
    c = lambda f, k='L': (lambda v: v.mean() if len(v) >= 5 else np.nan)(np.concatenate([s[k][f(s)] for s in S])); v = lambda s: s['r'] == 1; o = {}
    two = lambda s, r: (s['r'] == r) & np.array([sum((s['s'] == a) & (s['r'] == r)) > 1 for a in s['s']]); nl = lambda s: s['last'] == 0; small = lambda s: s['func'] == 1
    st, wk = c(lambda s: v(s) & nl(s) & (s['ac'] == 1)), c(lambda s: v(s) & nl(s) & (s['st'] == 0) & ~small(s)); o['strong less weak vowels'] = st - wk; o['strong vowels'] = st; o['weak vowels'] = wk; o['vowels with second stress'] = c(lambda s: v(s) & nl(s) & (s['st'] == 2)); o['vowels of small words'] = c(lambda s: v(s) & nl(s) & small(s)); o['consonants of small words'] = c(lambda s: ~v(s) & nl(s) & small(s))
    ba, a1 = c(lambda s: (s['r'] == 0) & nl(s) & ~small(s) & ~two(s, 0)), c(lambda s: (s['r'] == 2) & nl(s) & ~small(s) & ~two(s, 2)); o['one consonant before the vowel'] = ba; o['one consonant after the vowel'] = a1; o['groups of consonants before'] = c(lambda s: nl(s) & two(s, 0) & ~small(s)); o['groups of consonants after'] = c(lambda s: nl(s) & two(s, 2) & ~small(s)); o['consonants before a strong vowel less before a weak one'] = c(lambda s: (s['r'] == 0) & nl(s) & (s['ac'] == 1)) - c(lambda s: (s['r'] == 0) & nl(s) & (s['st'] == 0) & ~small(s))
    o['last syllable of a sentence, vowel'] = c(lambda s: v(s) & (s['end'] == 1)); o['last syllable of a sentence, consonants after it'] = c(lambda s: (s['r'] == 2) & (s['end'] == 1)); o['last syllable of a sentence, consonants before it'] = c(lambda s: (s['r'] == 0) & (s['end'] == 1)); o['last syllable before a pause inside, vowel'] = c(lambda s: v(s) & (s['last'] == 1) & (s['end'] == 0)); e = lambda s: s['end'][np.minimum(len(s['s']) - 1, np.searchsorted(s['s'], s['s'] + 1))] == 1; o['syllable before the last one, vowel'] = c(lambda s: v(s) & (s['end'] == 0) & e(s) & nl(s))
    x = [(np.linspace(0, 1, len(s['L'])), s['res'], s['m']) for s in S if len(s['L']) >= 20]; o['last third less first third of a sentence'] = np.mean([r[(t > .67) & m].mean() - r[(t < .33) & m].mean() for t, r, m in x if ((t > .67) & m).sum() > 2]) if x else np.nan
    W = [np.array([s['res'][(s['w'] == w) & s['m']].mean() for w in np.unique(s['w'][s['m']])]) for s in S]; o['speed of a word against the usual one, SD'] = np.sqrt(np.mean([w.var() for w in W])); o['the same, content words only'] = np.sqrt(np.mean([np.var([s['res'][(s['w'] == w) & s['m']].mean() for w in np.unique(s['w'][s['m'] & (s['func'] == 0)])]) for s in S])); o['neighbouring words have a like speed, r'] = np.corrcoef(np.concatenate([w[:-1] - w.mean() for w in W]), np.concatenate([w[1:] - w.mean() for w in W]))[0, 1]
    o['SD of ln length in a sentence'] = np.mean([s['L'][s['m']].std() for s in S]); o['the same, vowels'] = np.mean([s['L'][s['m'] & v(s)].std() for s in S if (s['m'] & v(s)).sum() > 3]); o['the same, consonants'] = np.mean([s['L'][s['m'] & ~v(s)].std() for s in S]); o['speed, sounds for 1 s'] = np.exp(np.mean([s['speed'] for s in S])); o['speed from sentence to sentence, SD of ln'] = np.std([s['speed'] - 0 for s in S]); return o
def kinds(S): 
    d = {}; [d.setdefault(p, []).append(l) for s in S for p, l, m in zip(s['p'], s['L'], s['m']) if m]; return {p: np.mean(v) for p, v in d.items() if len(v) >= 3}
if __name__ == '__main__':
    sex = json.load(open(sys.argv[1])); L = lambda a: [r for f in a.split(',') for r in pickle.load(open(f, 'rb'))]; RD = L(sys.argv[3]); OU = L(sys.argv[4]); by = {}; [by.setdefault(r['reader'], []).append(r) for r in RD]; BI = pickle.load(open(os.environ['BIAS'], 'rb')) if os.environ.get('BIAS') else None; A = {n: rows(v, BI) for n, v in by.items()}; bo = {}; [bo.setdefault(r['reader'], []).append(r) for r in OU]; Z = {n: rows(v) for n, v in bo.items()}; O = {}
    for g, names in (('F', sys.argv[5]), ('M', sys.argv[6])):
        N = names.split(','); D = [n for n in A if sex.get(n) == g]; K = {o: {n: [k for k in A[n] if k in Z[o] and len(A[n][k]['p']) == len(Z[o][k]['p'])] for n in D} for o in N}; Q = [n for n in D if len(K[N[0]][n]) >= 4]; X = {n: measures([A[n][k] for k in K[N[0]][n]]) for n in Q}; Y = {o: {n: (measures([Z[o][k] for k in K[o][n]]), measures([A[n][k] for k in K[o][n]])) for n in Q if len(K[o][n]) >= 3} for o in N}; O[g] = dict(readers=len(Q), sentences=sum(len(K[N[0]][n]) for n in Q), measures={}, kinds={})
        print(f'\n{"women" if g == "F" else "men"}: {len(Q)} readers, {O[g]["sentences"]} sentences\n{"":56s}|     5 %    25 %    50 %    75 %    95 % |' + ''.join(f' {o[:14]:>14s} (pair, side)' for o in N))
        for k in X[Q[0]]:
            q = np.nanquantile([X[n][k] for n in Q], [.05, .25, .5, .75, .95]); t = f'{k:56s}|' + ''.join('%8.3f' % v for v in q) + ' |'; e = dict(readers=[float(v) for v in q])
            for o in N: v = np.nanmean([a[k] for a, _ in Y[o].values()]); d = np.array([a[k] - b[k] for a, b in Y[o].values()]); d = d[np.isfinite(d)]; p = np.median(d); s = 100 * np.mean(np.sign(d) == np.sign(p)); e[o] = [float(v), float(p), float(s), float(np.std(d) / len(d) ** .5)]; t += f'{v:9.3f}{"*" if not q[0] <= v <= q[4] else "+" if not q[1] <= v <= q[3] else " "} ({p:+.3f},{s:3.0f} %)'
            O[g]['measures'][k] = e; print(t)
        r = {o: [np.corrcoef(Z[o][k]['L'], A[n][k]['L'])[0, 1] for n in Q for k in K[o][n]] for o in N}; rv = {o: [np.corrcoef(Z[o][k]['L'][m], A[n][k]['L'][m])[0, 1] for n in Q for k in K[o][n] for m in [Z[o][k]['r'] == 1] if m.sum() > 5] for o in N}; O[g]['r'] = {o: [float(np.mean(r[o])), float(np.std(r[o]) / len(r[o]) ** .5), float(np.nanmean(rv[o]))] for o in N}; print('r with the reader of the same sentence (all sounds; vowels)', {o: f'{v[0]:.3f} +- {v[1]:.3f}; {v[2]:.3f}' for o, v in O[g]['r'].items()})
        for o in N[:1]:
            C = {n: (kinds([Z[o][k] for k in K[o][n]]), kinds([A[n][k] for k in K[o][n]])) for n in Q}; P = sorted({p for a, b in C.values() for p in a if p in b}); t = []
            for p in P:
                d = np.array([a[p] - b[p] for a, b in C.values() if p in a and p in b])
                if len(d) >= 6: O[g]['kinds'][p] = [float(np.median(d)), float(np.std(d) / len(d) ** .5), len(d)]; t.append((p, np.median(d), np.std(d) / len(d) ** .5))
            print(f'{o} less the reader, single sounds (ln, standard error): ' + '  '.join(f'{p} {m:+.2f} ({s:.2f})' for p, m, s in sorted(t, key=lambda a: -abs(a[1]))))
    json.dump(O, open(sys.argv[2], 'w'), indent=0)
