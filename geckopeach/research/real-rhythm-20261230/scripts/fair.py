"""Tables of task 1: rhythm and melody of ours and of Kokoro among the readers, with each kind of borders.   python3 fair.py <features.pkl> <who.json> <phrases.json> <out.json>"""
import json, pickle, sys, warnings, numpy as np; from collections import defaultdict; warnings.simplefilter('ignore')
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); STOP = set('P T K B D G CH JH'.split())
R = pickle.load(open(sys.argv[1], 'rb')); W = json.load(open(sys.argv[2])); PH = json.load(open(sys.argv[3])); OUT = {}
def info(i): # one entry for each sound: sound, stress, word, last word of a phrase or sentence ...
    o = []; n = sum(len(c['words']) for c in PH[i]); k = 0
    for ci, c in enumerate(PH[i]):
        for u, w in enumerate(c['words']):
            v = [j for j, q in enumerate(w['phones']) if q[0] in V]
            for j, (p, s) in enumerate(w['phones']):
                x = 'vowel' if p in V else 'on' if v and j < v[0] else 'coda' if not v or j > v[-1] else 'mid'; nb = [w['phones'][t][0] for t in (j - 1, j + 1) if 0 <= t < len(w['phones'])]
                o.append(dict(p=p, s=s, w=k, func=w['func'], end=k == n - 1, comma=u == len(c['words']) - 1 and k < n - 1, x=x, lastv=bool(v) and j == v[-1], after=bool(v) and j > v[-1], group=p not in V and any(q not in V for q in nb), text=w['text'], syl=len(v)))
            k += 1
    return o
I = {i: info(i) for i in PH}; ld = lambda d: np.log(np.maximum(d, .01)) - np.log(np.maximum(d, .01)).mean(); C = {'vowel': lambda q: q['p'] in V, 'cons': lambda q: q['p'] not in V}; M_ = {(k, i): np.array([f(q) for q in I[i]]) for k, f in C.items() for i in I}
def words(i, d): w = np.array([q['w'] for q in I[i]]); return ld(np.bincount(w, d))
def prof(n, i, m): return ld(R[n][i][m]['dur'])
def cor(a, b): k = np.isfinite(a) & np.isfinite(b); return np.corrcoef(a[k], b[k])[0, 1] if k.sum() > 3 else np.nan
st = lambda f: 12 * np.log2(np.array(f) / 100)
def kindsof(q, k): return dict(all=np.ones(len(q), bool), vowels=M_['vowel', k], consonants=M_['cons', k])
GROUPS = {'last vowel of the sentence': lambda q: q['end'] and q['lastv'], 'consonants after it': lambda q: q['end'] and q['after'], 'rest of the last word': lambda q: q['end'] and not q['lastv'] and not q['after'], 'last vowel before a comma': lambda q: q['comma'] and q['lastv'], 'consonants after it, before a comma': lambda q: q['comma'] and q['after'],
 'vowel of a function word': lambda q: q['func'] and q['p'] in V and not q['end'] and not q['comma'], 'consonants of a function word': lambda q: q['func'] and q['p'] not in V and not q['end'] and not q['comma'], 'weak vowel (content word)': lambda q: not q['func'] and q['p'] in V and q['s'] == 0 and not q['end'] and not q['comma'], 'strong vowel (content word)': lambda q: not q['func'] and q['p'] in V and (q['s'] or 0) > 0 and not q['end'] and not q['comma'],
 'consonants before the vowel, single': lambda q: not q['func'] and q['x'] == 'on' and not q['group'] and not q['end'], 'consonants before the vowel, group': lambda q: not q['func'] and q['x'] == 'on' and q['group'] and not q['end'], 'consonants after the vowel, single': lambda q: not q['func'] and q['x'] == 'coda' and not q['group'] and not q['end'] and not q['comma'], 'consonants after the vowel, group': lambda q: not q['func'] and q['x'] == 'coda' and q['group'] and not q['end'] and not q['comma'], 'consonants inside a word': lambda q: q['x'] == 'mid' and not q['end']}
def one(n, ids, m, others):
    """all measures of one person on these texts; others = the readers of the mean"""
    r = {}; Q = [i for i in ids if i in R[n] and m in R[n][i]]
    if len(Q) < max(3, .5 * len(ids)): return None
    D = {i: R[n][i][m] for i in Q}; a = {i: ld(D[i]['dur']) for i in Q}; sp = {i: np.log(len(I[i]) / (D[i]['total'] - sum(p for p, _ in R[n][i]['wordpause'] if p >= .1))) for i in Q}
    lv = {i: [k for k, q in enumerate(I[i]) if q['p'] in V][-1] for i in Q}
    r['rhythm: last vowel against the other vowels (ln)'] = np.mean([a[i][lv[i]] - np.mean([a[i][k] for k, q in enumerate(I[i]) if q['p'] in V and k != lv[i]]) for i in Q]); r['rhythm: spread of the vowels (SD of ln)'] = np.mean([a[i][M_['vowel', i]].std() for i in Q]); r['rhythm: spread of all sounds'] = np.mean([a[i].std() for i in Q])
    r['rhythm: sounds for 1 s'] = np.exp(np.mean(list(sp.values()))); r['rhythm: speed from sentence to sentence (SD of ln)'] = np.std(list(sp.values()))
    wp = [(p, c, i) for i in Q for p, c in R[n][i]['wordpause']]; r['pauses: % of the time'] = 100 * np.mean([sum(p for p, _ in R[n][i]['wordpause'] if p >= .1) / D[i]['total'] for i in Q]); c = [p for p, c, _ in wp if c]; r['pauses: at commas, how often (%)'] = 100 * np.mean(np.array(c) >= .1) if c else np.nan; r['pauses: length at commas (ms)'] = 1000 * np.mean([p for p in c if p >= .1]) if any(p >= .1 for p in c) else np.nan; r['pauses: at other places, for 100 borders of words'] = 100 * np.mean([p >= .1 for p, c, _ in wp if not c]); r['pauses: 200 ms or longer at other places, for 100 borders'] = 100 * np.mean([p >= .2 for p, c, _ in wp if not c])
    f = {i: st(D[i]['f0']) for i in Q}; med = np.nanmedian(np.concatenate(list(f.values()))); f = {i: v - med for i, v in f.items()}; fin = lambda v: v[np.isfinite(v)]
    r['melody: middle (Hz)'] = 100 * 2 ** (med / 12); r['melody: mean step from vowel to vowel'] = np.mean([np.abs(np.diff(fin(v))).mean() for v in f.values() if len(fin(v)) > 2]); r['melody: middle step from vowel to vowel'] = np.median(np.concatenate([np.abs(np.diff(fin(v))) for v in f.values()])); r['melody: width in a sentence (SD)'] = np.mean([np.nanstd(v) for v in f.values()])
    r['melody: last vowel with a pitch, against the middle'] = np.mean([fin(v)[-1] for v in f.values() if len(fin(v)) > 3]); z = [f[i][lv[i]] for i in Q]; r['melody: last vowel itself, against the middle'] = np.nanmean([v if v > -14 else np.nan for v in z]); r['melody: last vowel without a pitch or more than 14 semitones down (%)'] = 100 * np.mean([not v > -14 for v in z]); r['melody: last vowel, middle value (no pitch counts as low)'] = float(np.median([v if v > -14 else -14 for v in z])); r['melody: vowel before the last one'] = np.nanmean([f[i][[k for k, q in enumerate(I[i]) if q['p'] in V][-2]] for i in Q]); r['melody: part of the last vowel with voice'] = np.mean([D[i]['voiced'][lv[i]] for i in Q])
    r['melody: movement inside a vowel'] = np.mean([abs(v) for i in Q for v in D[i]['move'] if abs(v) < 8]); r['melody: height from sentence to sentence (SD)'] = np.std([np.nanmean(v) for v in f.values()]); r['melody: fall from start to end'] = np.mean([np.polyfit(np.arange(len(fin(v))) / len(fin(v)), fin(v), 1)[0] for v in f.values() if len(fin(v)) > 4])
    G = defaultdict(list)
    for i in Q:
        for q, v in zip(I[i], D[i]['mel']):
            if v is not None: G[q['p']].append(v)
    c = [np.mean(v, 0) for k, v in G.items() if len(v) >= 5]; r['sound: distance between the vowels (dB)'] = np.std(c, 0).mean() if len(c) > 5 else np.nan
    if others:
        mean = {i: np.mean([ld(R[o][i][m]['dur']) for o in others if i in R[o] and m in R[o][i]], 0) for i in Q}; mw = {i: np.mean([words(i, R[o][i][m]['dur']) for o in others if i in R[o] and m in R[o][i]], 0) for i in Q}; mf = {i: np.nanmean([st(R[o][i][m]['f0']) - np.nanmean(st(R[o][i][m]['f0'])) for o in others if i in R[o] and m in R[o][i]], 0) for i in Q}
        for k in ('all', 'vowels', 'consonants'): r[f'likeness: lengths of {k} sounds (r)'.replace('all', 'all').replace('vowels sounds', 'vowels').replace('consonants sounds', 'consonants')] = np.mean([cor(a[i][s], mean[i][s]) for i in Q for s in [kindsof(I[i], i)[k]]])
        r['likeness: lengths of words (r)'] = np.nanmean([cor(words(i, D[i]['dur']), mw[i]) for i in Q]); r['likeness: melody (r)'] = np.nanmean([cor(f[i], mf[i]) for i in Q]); r['likeness: distance of the lengths (SD of ln)'] = np.sqrt(np.mean(np.concatenate([(a[i] - mean[i]) ** 2 for i in Q])))
        ms = {i: np.mean([np.log(len(I[i]) / (R[o][i][m]['total'] - sum(p for p, _ in R[o][i]['wordpause'] if p >= .1))) for o in others if i in R[o] and m in R[o][i]]) for i in Q}; e = np.array([sp[i] - ms[i] for i in Q]); r['rhythm: speed from sentence to sentence, own part (SD of ln)'] = e.std(); r['rhythm: speed like the mean reader (r over sentences)'] = np.corrcoef([sp[i] for i in Q], [ms[i] for i in Q])[0, 1]
        al = [o for o in R if o[0] == 'p' and W[o]['accent'] in ('American', 'Canadian') and o != n]; odd = [(p, np.mean([R[o][i]['wordpause'][k][0] >= .1 for o in al if i in R[o]])) for i in Q for k, (p, _) in enumerate(R[n][i]['wordpause'])]
        r['pauses: 150 ms or longer where less than 1 of 10 readers makes one, in 10 sentences'] = 10 * sum(p >= .15 and v < .1 for p, v in odd) / len(Q); r['pauses: left out where more than half of the readers make one, in 10 sentences'] = 10 * sum(p < .1 and v > .5 for p, v in odd) / len(Q)
        g = defaultdict(list)
        for i in Q:
            for k, q in enumerate(I[i]):
                x = a[i][k] - mean[i][k]; g['sound ' + q['p']].append(x)
                for G_, fn in GROUPS.items():
                    if fn(q): g[G_].append(x)
        r['groups'] = {k: (float(np.mean(v)), len(v)) for k, v in g.items()}; r['_dev'] = {i: a[i] - mean[i] for i in Q}; r['_mean'] = mean
    return r
def repaired(r, how): # r of the lengths if the mean fault of each group (or of each kind of sound) were taken away
    g = r['groups']; o = []
    for i, d in r['_dev'].items():
        x = d.copy()
        for k, q in enumerate(I[i]):
            if 'sound' in how: x[k] -= g['sound ' + q['p']][0]
        if 'place' in how:
            for k, q in enumerate(I[i]):
                for G_, fn in GROUPS.items():
                    if fn(q): x[k] -= PL[G_] if 'sound' in how else g[G_][0]; break
        o.append(cor(x + r['_mean'][i], r['_mean'][i]))
    return float(np.mean(o))
S24 = [i for i in PH if i[0] == 's']; txt = lambda v: f'{v:8.2f}'
for g in 'FM':
    us = [n for n in W if n[0] == 'p' and W[n]['sex'] == g and W[n]['accent'] in ('American', 'Canadian') and n in R]; uk = [n for n in W if n[0] == 'p' and W[n]['sex'] == g and n not in us and n in R]; li = [n for n in W if n[0] == 'l' and W[n]['sex'] == g and n in R]; P = ['our' + g, 'kok' + g]; o = OUT[g] = {}
    print(f'\n######## {dict(F="WOMEN", M="MEN")[g]}: {len(us)} readers USA and Canada, {len(uk)} other, {len(li)} LibriTTS'); ALL = {}
    for m in ('ps', 'kok', 'ours', 'own'):
        T = {n: one(n, S24, m, [k for k in us if k != n]) for n in us} if m != 'own' else dict(ALL['ps'][0]); T = {n: v for n, v in T.items() if v}
        for n in P: # own borders: ours and Kokoro against the readers with PocketSphinx borders
            if m == 'own':
                sv = {}
                for i in S24:
                    if i in R[n]: sv[i] = R[n][i].get('ps'); R[n][i]['ps'] = R[n][i]['own']
                T[n] = one(n, S24, 'ps', us)
                for i, v in sv.items(): R[n][i]['ps'] = v
            else: T[n] = one(n, S24, m, us)
        if m == 'ps' and 'espeak' in R: T['espeak'] = one('espeak', S24, m, us)
        if m == 'ps':
            for n in uk: T[n] = one(n, S24, m, us)
        ALL[m] = (T, None)
    rows = {}; o['vctk'] = {}
    lib = {}
    for n in li:
        ids = [i for i in PH if i.startswith(n + '_')]
        for k in [n, *P]:
            v = one(k, [i for i in ids if i in R.get(k, {}) and i in R[P[1]]] if P[1] in R else ids, 'ps', None)
            if v: lib.setdefault(n, {})[k] = v
    keys = [k for k in ALL['ps'][0][P[0]] if k[0] != '_' and k != 'groups']
    print(f"{'measure':70s} | PocketSphinx: ours, Kokoro (eSpeak NG) | readers 5 % middle 95 % (UK middle) | laid on Kokoro: ours, readers | laid on ours: ours, readers | own: ours, Kokoro || LibriTTS (same texts): readers 25 % middle 75 %, ours, Kokoro")
    for k in keys:
        A = {m: [ALL[m][0][n][k] for n in us if ALL[m][0].get(n)] for m in ('ps', 'kok', 'ours')}; q = np.nanquantile(A['ps'], [.05, .5, .95]) if g == 'F' else np.nanquantile(A['ps'], [0, .5, 1]); val = lambda m, n: ALL[m][0][n][k] if ALL[m][0].get(n) else np.nan; u = np.nanmedian([ALL['ps'][0][n][k] for n in uk if ALL['ps'][0].get(n)])
        L = [[lib[n][x][k] for n in lib if x in lib[n] and k in lib[n][x]] for x in (None,)] if False else None; lr = [lib[n][n][k] for n in lib if n in lib[n] and k in lib[n][n]]; lo, lk = [[lib[n][x][k] for n in lib if x in lib[n] and k in lib[n][x]] for x in P]
        qk, qo = [np.nanquantile(A[m], [.05, .5, .95] if g == 'F' else [0, .5, 1]) for m in ('kok', 'ours')]; ql = np.nanquantile(lr, [.25, .5, .75]) if lr else [np.nan] * 3; mark = '*' if val('ps', P[0]) < q[0] or val('ps', P[0]) > q[2] else ' '
        o['vctk'][k] = dict(espeak=val('ps', 'espeak'), ours=val('ps', P[0]), kokoro=val('ps', P[1]), low=q[0], middle=q[1], high=q[2], uk=u, laid_kokoro=[val('kok', P[0]), *qk], laid_ours=[val('ours', P[0]), val('ours', P[1]), *qo], own=[val('own', P[0]), val('own', P[1])], libri=[*ql, float(np.nanmean(lo)) if lo else np.nan, float(np.nanmean(lk)) if lk else np.nan])
        f = lambda *v: ' '.join('%6.2f' % x for x in v); print(f"{k:70s} |{f(val('ps', P[0]), val('ps', P[1]))} ({f(val('ps', 'espeak'))}){mark}|{f(*q)} ({f(u)}) |{f(val('kok', P[0]))},{f(*qk)} |{f(val('ours', P[0]), val('ours', P[1]))},{f(*qo)} |{f(val('own', P[0]), val('own', P[1]))} ||{f(*ql)},{f(*(np.nanmean(x) if x else np.nan for x in (lo, lk)))}")
    # single pairs
    pr = lambda a, b, ids, key: np.nanmean([cor(key(a, i), key(b, i)) for i in ids if i in R[a] and i in R[b]]) if any(i in R[a] and i in R[b] for i in ids) else np.nan; ky = dict(sounds=lambda n, i: prof(n, i, 'ps'), words=lambda n, i: words(i, R[n][i]['ps']['dur']), melody=lambda n, i: st(R[n][i]['ps']['f0']))
    for kn, key in ky.items():
        rr = [pr(a, b, S24, key) for x, a in enumerate(us) for b in us[x + 1:]]; ro = [pr(P[0], a, S24, key) for a in us]; rk = [pr(P[1], a, S24, key) for a in us]; lo = [pr(P[0], n, [i for i in PH if i.startswith(n + '_')], key) for n in li]; lk = [pr(P[1], n, [i for i in PH if i.startswith(n + '_')], key) for n in li]; ok = pr(P[0], P[1], S24, key)
        o.setdefault('pairs', {})[kn] = dict(reader_reader=np.nanmean(rr), ours_reader=np.nanmean(ro), kokoro_reader=np.nanmean(rk), ours_kokoro=ok, libri_ours=np.nanmean(lo), libri_kokoro=np.nanmean(lk)); print('pairs,', kn, {a: round(float(b), 2) for a, b in o['pairs'][kn].items()}, 'LibriTTS readers nearer to Kokoro than to ours: %d of %d' % (sum(b > a for a, b in zip(lo, lk)), len(li)))
    # places
    T = ALL['ps'][0]; TK = ALL['kok'][0]; TO = ALL['own'][0]; print('\nplaces and sounds: ours less the mean reader in %, (distance in SD of the readers), Kokoro the same; [borders laid on Kokoro: ours; own borders: ours, Kokoro]; number'); o['places'] = {}
    for k, (v, n) in sorted(T[P[0]]['groups'].items(), key=lambda a: (a[0][:6] == 'sound ', -abs(a[1][0]))):
        if n < 5: continue
        s = np.std([T[r]['groups'][k][0] for r in us if T.get(r)]); pc = lambda x: 100 * (np.exp(x) - 1); w = T[P[1]]['groups'][k][0]; o['places'][k] = dict(ours=pc(v), ours_sd=v / s, kokoro=pc(w), kokoro_sd=w / s, laid_kokoro=pc(TK[P[0]]['groups'][k][0]), own=pc(TO[P[0]]['groups'][k][0]), own_kokoro=pc(TO[P[1]]['groups'][k][0]), n=n)
        print(f"{k:45s} {pc(v):+5.0f} % ({v / s:+5.1f})   Kokoro {pc(w):+5.0f} % ({w / s:+5.1f})   [{pc(TK[P[0]]['groups'][k][0]):+4.0f}; {pc(TO[P[0]]['groups'][k][0]):+4.0f} {pc(TO[P[1]]['groups'][k][0]):+4.0f}]  {n}")
    for n in P: b = T[n]['likeness: lengths of all sounds (r)']; print(n, 'r of the lengths %.2f; without the mean fault of each sound %.2f; without that of each place %.2f' % (b, repaired(T[n], ('sound',)), repaired(T[n], ('place',)))); o.setdefault('repaired', {})[n] = [b, repaired(T[n], ('sound',)), repaired(T[n], ('place',))]
json.dump(OUT, open(sys.argv[4], 'w'), indent=0, default=float)
