"""Plans of our forms against readers of the same texts, no sound of ours needed (numbers of both from the plan or from rows.mjs / lines.py).   python3 against.py <plan.json> <prefix of rows.mjs> <lines.jsonl> [forms ...]
Reader values are for each reader; the table gives 5, 25, 50, 75, 95 %."""
import json, sys, warnings, numpy as np; from base import Table; warnings.simplefilter('ignore')
def measures(S):
    """S: list of sentences dict(pauses, ends, y [n, 4] with nan, accent, syl speed)"""
    r = {}; pa = [(p, e) for s in S for p, e in zip(s['pauses'], s['ends'][:-1])] ; c = [p for p, e in pa if e]; o = [p for p, e in pa if not e]
    r['pauses, % of the time'] = 100 * np.mean([sum(p for p in s['pauses'] if p >= .1) / s['total'] for s in S]); r['commas with a pause, %'] = 100 * np.mean(np.array(c) >= .1) if len(c) > 7 else np.nan; r['other borders with a pause, %'] = 100 * np.mean(np.array(o) >= .1)
    r['length of a pause at a comma, s'] = np.mean([p for p in c if p >= .1] or [np.nan]); r['length of another pause, s'] = np.mean([p for p in o if p >= .1] or [np.nan])
    m = [np.nanmean(s['y'], 1) for s in S]; mid = np.nanmedian(np.concatenate(m)); m = [v - mid for v in m]; r['width, all'] = np.nanstd(np.concatenate(m)); r['width in a sentence'] = np.nanmean([np.nanstd(v) for v in m]); r['height from sentence to sentence, SD'] = np.nanstd([np.nanmean(v) for v in m]); r['speed from sentence to sentence, SD'] = np.nanstd([s['speed'] for s in S]); r['speed'] = np.nanmean([s['speed'] for s in S])
    f = lambda v: v[np.isfinite(v)]; st = np.concatenate([np.abs(np.diff(f(v))) for v in m]); r['step, mean'] = st.mean(); r['step, middle'] = np.median(st); r['step, 95 %'] = np.quantile(st, .95); r['step, largest 0.5 %'] = np.quantile(st, .995)
    A = [np.array(s['accent']) > 0 for s in S]; r['strong less other syllables'] = np.nanmean([np.nanmean(v[a]) - np.nanmean(v[~a]) for v, a in zip(m, A) if a.any() and (~a).any()]); r['strong syllables, SD in a sentence'] = np.nanmean([np.nanstd(v[a]) for v, a in zip(m, A) if a.sum() > 2])
    r['last syllable'] = np.nanmean([v[-1] - np.nanmean(v) for v, s in zip(m, S) if s['ends'][-1] != '?']); r['last syllable, SD'] = np.nanstd([v[-1] - np.nanmean(v) for v in m]); r['first syllables'] = np.nanmean([np.nanmean(v[:2]) - np.nanmean(v) for v in m]); r['highest'] = np.nanmean([np.nanmax(v) for v in m]); r['highest of all'] = max(np.nanmax(v) for v in m); r['lowest of all'] = min(np.nanmin(v) for v in m)
    r['movement in a syllable'] = np.nanmean([np.nanmean(np.nanmax(s['y'], 1) - np.nanmin(s['y'], 1)) for s in S]); g = np.array([np.interp(np.linspace(0, 1, 20), np.linspace(0, 1, len(f(v))), f(v)) for v in m if len(f(v)) > 5]); g -= g.mean(1, keepdims=True); k = np.corrcoef(g); r['tune like the next one, r'] = k[np.triu_indices(len(g), 1)].mean()
    return r
def readers(T, L):
    """{ reader: [sentences for measures()] }"""
    RD = {}; F = T.first; at = {}
    for j, q in enumerate(T.S):
        n = q['reader']
        if n not in T.who: continue
        a, b = F[j], F[j + 1]; u = L[q['id'], n]; ws = [(w, i == len(p['words']) - 1 and p['end'] or '') for p in u['phrases'] for i, w in enumerate(p['words'])]; k = s0 = at.get((q['id'], n), 0)
        while k < len(ws) - 1 and ws[k][1] in ('', ','): k += 1
        at[q['id'], n] = k + 1; m, w = T.who[n]; y = np.where(T.o[a:b] > 0, T.y[a:b], np.nan)
        if not np.isfinite(y).any(1).sum() > 3: continue
        RD.setdefault(n, []).append(dict(pauses=u['quiet'][s0:k], ends=[e for _, e in ws[s0:k + 1]], y=y, accent=T.strong[a:b], total=q['total'] + sum(p for p in u['quiet'][s0:k] if p >= .1), speed=np.log(q['phones'].count(' ') + 1) - np.log(q['total']), id=q['id'], place=q['place'], last=y[-1]))
    return RD
def lines(f): return {(q['id'], q['reader']): q for q in map(json.loads, open(f))}
def table(name, a, b):
    print(f'\n{name}\n{"":38s}   ours |     5 %    25 %    50 %    75 %    95 %')
    for k in a[0]: v = np.array([x[k] for x in a]); w = np.nanmean([x[k] for x in b]); q = np.nanquantile(v, [.05, .25, .5, .75, .95]); print(f'{k:38s} {w:6.2f} {"*" if not q[0] <= w <= q[4] else "+" if not q[1] <= w <= q[3] else " "}|' + ''.join('%8.2f' % z for z in q))
def ours(O, o, sent):
    R = []
    for s in sent:
        q = O[o].get(s['id']); q = q and s['place'] < len(q) and q[s['place']]
        if not q or len(q['accent']) != len(s['accent']): continue
        n = len(q['p']); pz = sum(q['pauses']); tot = q['t1'][-1] - q['t0'][0]; R.append(dict(pauses=q['pauses'][:-1], ends=q['ends'], y=np.array(q['y']), accent=q['accent'], total=tot, speed=np.log(n) - np.log(tot - pz)))
    return R
if __name__ == '__main__':
    O = json.load(open(sys.argv[1])); T = Table(sys.argv[2]); RD = readers(T, lines(sys.argv[3]))
    for o in sys.argv[4:] or list(O):
        g = 'F' if o.startswith('woman') else 'M'; Q = [n for n in RD if T.sex[n] == g and len(RD[n]) >= 20]; table(f'{o}, {len(Q)} readers, {sum(len(RD[n]) for n in Q)} sentences', [measures(RD[n]) for n in Q], [measures(ours(O, o, RD[n])) for n in Q])
