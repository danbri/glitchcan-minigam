"""Where do the lengths and the melody differ from the readers? Two corpora, two kinds of borders.   python3 places.py <features.pkl> <who.json> <phrases.json> <out.json>
VCTK: ours less the mean reader, and its distance in SD of the readers. LibriTTS: mean over the readers of (ours less this reader), and how many readers have this sign."""
import sys, json, numpy as np
ARGS = list(sys.argv); sys.argv = [*ARGS[:4], '/dev/null']; import io, contextlib
with contextlib.redirect_stdout(io.StringIO()): from fair import *
MEL = {'function word': lambda q: q['p'] in V and q['func'] and not q['end'], 'weak vowel of a content word': lambda q: q['p'] in V and not q['func'] and q['s'] == 0 and not q['end'], 'strong vowel of a content word': lambda q: q['p'] in V and not q['func'] and (q['s'] or 0) > 0 and not q['end'], 'last vowel before a comma': lambda q: q['comma'] and q['lastv'], 'last word, not its last vowel': lambda q: q['p'] in V and q['end'] and not q['lastv'], 'last vowel': lambda q: q['end'] and q['lastv']}
def third(i, k): v = [j for j, q in enumerate(I[i]) if q['p'] in V]; return v.index(k) * 3 // len(v)
for t, a in enumerate(('first', 'middle', 'last')): MEL[f'{a} third of the sentence'] = t
def val(n, i, m, what): return ld(R[n][i][m]['dur']) if what == 'length' else (lambda f: f - np.nanmean(f))(st(R[n][i][m]['f0']))
def table(who, ref, ids, m, what): # who less ref for each place
    g = defaultdict(list)
    for i in ids:
        if i not in R[who] or not R[who][i].get(m) or ref(i) is None: continue
        d = val(who, i, m, what) - ref(i)
        for k, q in enumerate(I[i]):
            if not np.isfinite(d[k]): continue
            if what == 'length':
                g['sound ' + q['p']].append(d[k])
                for G_, fn in GROUPS.items():
                    if fn(q): g[G_].append(d[k])
            else:
                for G_, fn in MEL.items():
                    if (q['p'] in V and third(i, k) == fn) if isinstance(fn, int) else fn(q): g[G_].append(d[k])
    return {k: (float(np.mean(v)), len(v)) for k, v in g.items()}
PLACES = {}
for g in 'FM':
    us = [n for n in W if n[0] == 'p' and W[n]['sex'] == g and W[n]['accent'] in ('American', 'Canadian') and n in R]; li = [n for n in W if n[0] == 'l' and W[n]['sex'] == g and n in R]
    for what in ('length', 'melody'):
        X = {}
        for m in ('ps', 'kok'):
            mean = lambda i, no=None: np.nanmean([val(o, i, m, what) for o in us if o != no and i in R[o] and m in R[o][i]], 0)
            for n in ('our' + g, 'kok' + g): X[m, n] = table(n, mean, S24, m, what) if m in R[n]['s00'] else {}
            X[m, 'sd'] = {}; T = [table(n, lambda i, n=n: mean(i, n), S24, m, what) for n in us]
            for k in X[m, 'our' + g]: X[m, 'sd'][k] = np.std([t[k][0] for t in T if k in t])
        L = {n: [table(n, lambda i, r=r: val(r, i, 'ps', what) if i in R[r] and R[r][i].get('ps') else None, [i for i in PH if i.startswith(r + '_')], 'ps', what) for r in li] for n in ('our' + g, 'kok' + g)}; o = PLACES[g + ' ' + what] = {}; u = (lambda x: 100 * (np.exp(x) - 1)) if what == 'length' else (lambda x: x)
        print(f"\n== {g} {what} ({'%' if what == 'length' else 'semitones'}): place | VCTK PocketSphinx: ours (SD), Kokoro (SD) | VCTK laid on Kokoro: ours (SD) | LibriTTS PocketSphinx: ours (readers with this sign), Kokoro")
        for k, (v, n) in sorted(X['ps', 'our' + g].items(), key=lambda a: (a[0][:6] == 'sound ', -abs(a[1][0]))):
            if n < 10 or k not in X['kok', 'our' + g]: continue
            w = X['ps', 'kok' + g][k][0]; z = X['kok', 'our' + g][k][0]; q = {h: [t[k][0] for t in L[h] if k in t] for h in L}; a = np.mean(q['our' + g]); b = np.mean(q['kok' + g]); s = np.mean(np.sign(q['our' + g]) == np.sign(a)); r = o[k] = dict(vctk=u(v), sd=v / X['ps', 'sd'][k], kokoro=u(w), kokoro_sd=w / X['ps', 'sd'][k], laid=u(z), laid_sd=z / X['kok', 'sd'][k], libri=u(a), libri_same_sign=float(s), libri_kokoro=u(b), n=n)
            f = '%+6.1f' if what == 'melody' else '%+5.0f'; both = np.sign(v) == np.sign(z) == np.sign(a) and abs(r['sd']) > 1.3 and abs(r['laid_sd']) > 1.3 and s >= .75; print(f"{k:42s}|{f % r['vctk']} ({r['sd']:+4.1f}) {f % r['kokoro']} ({r['kokoro_sd']:+4.1f}) |{f % r['laid']} ({r['laid_sd']:+4.1f}) |{f % r['libri']} ({100 * s:3.0f} %) {f % r['libri_kokoro']} | {n}{'  <== all agree' if both else ''}"); r['all_agree'] = bool(both)
json.dump(PLACES, open(ARGS[4], 'w'), indent=0, default=float)
