"""Test in the sound. LibriTTS: each reader and our voice say the same sentences. ARCTIC: nine readers say each sentence. All with PocketSphinx borders; semitones as they are, no width is changed.
  python3 test.py libri <prefix of rows.mjs> <lines.jsonl> <out.json>        python3 test.py arctic <prefix> <lines.jsonl> <out.json>"""
import json, sys, warnings, numpy as np; from base import Table; from against import readers, lines, measures; warnings.simplefilter('ignore')
kind, pre, ln, out = sys.argv[1:]; T = Table(pre, scale=False); RD = readers(T, lines(ln)); OURS = [n for n in RD if '-' in n]; R = [n for n in RD if '-' not in n]; O = {}; sex = lambda n: ('F' if n.startswith('woman') else 'M') if '-' in n else T.sex[n]
def show(g, name, a, now, new):
    q = np.nanquantile(a, [.05, .25, .5, .75, .95]); mark = lambda w: '*' if not q[0] <= w <= q[4] else '+' if not q[1] <= w <= q[3] else ' '; O.setdefault(g, {})[name] = dict(now=now, new=new, readers=[round(float(v), 3) for v in q]); print(f'{name:56s}{now:8.2f}{mark(now)}{new:8.2f}{mark(new)} |' + ''.join('%8.2f' % v for v in q))
def more(S):
    r = measures(S); r['longest pause inside a sentence, s'] = max([p for s in S for p in s['pauses']] or [0]); r['last syllable without a pitch, %'] = 100 * np.mean([not np.isfinite(s['last']).any() for s in S]); z = [np.nanmean(s['y'], 1) for s in S]; r['largest step between two syllables'] = max(np.nanmax(np.abs(np.diff(v[np.isfinite(v)]))) for v in z); return r
if kind == 'libri':
    for g, w in (('F', 'woman'), ('M', 'man')):
        Q = [n for n in R if sex(n) == g and len(RD[n]) >= 8]; ids = {n: {s['id'] for s in RD[n]} for n in Q}; own = {f: {s['id']: s for s in RD[f'{w}-{f}']} for f in ('now', 'rhythm')}; ids = {n: [i for i in v if all(i in own[f] for f in own)] for n, v in ids.items()}
        a = [more([s for s in RD[n] if s['id'] in ids[n]]) for n in Q]; b = {f: [more([own[f][i] for i in ids[n]]) for n in Q] for f in own}; print(f'\n{w}: {len(Q)} readers, {sum(map(len, ids.values()))} sentences\n{"":56s}     now     new |     5 %    25 %    50 %    75 %    95 %')
        for k in a[0]: show(w, k, [x[k] for x in a], *(float(np.nanmean([x[k] for x in b[f]])) for f in ('now', 'rhythm')))
else:
    S = {n: {s['id']: s for s in RD[n]} for n in RD}; LN = {}; 
    for q in T.S: LN[q['reader'], q['id']] = q
    I = sorted(set.intersection(*(set(S[n]) for n in RD))); print(len(I), 'sentences that all have;', {n: sex(n) for n in R}); m = lambda n, i: (lambda v: v - np.nanmean(v))(np.nanmean(S[n][i]['y'], 1)); cor = lambda a, b: (lambda k: np.corrcoef(a[k], b[k])[0, 1])(np.isfinite(a) & np.isfinite(b))

    dur = lambda n, i: (lambda v: np.log(v) - np.log(v).mean())(np.array([max(.03, b - a) for a, b in lines_[i, n]['b']])); lines_ = lines(ln)
    def of(n, others):
        wrong = [(p, np.mean([S[o][i]['pauses'][k] >= .1 for o in others])) for i in I for k, p in enumerate(S[n][i]['pauses'])]
        return {'pauses of 150 ms where no other reader makes one, in 10 sentences': 10 * sum(p >= .15 and v == 0 for p, v in wrong) / len(I), 'no pause where more than half of the readers make one, in 10 sentences': 10 * sum(p < .1 and v > .5 for p, v in wrong) / len(I), 'melody like the mean of the other readers (r)': np.mean([cor(m(n, i), np.nanmean([m(o, i) for o in others], 0)) for i in I]), 'melody like one other reader (r)': np.mean([cor(m(n, i), m(o, i)) for i in I for o in others]), 'lengths like the mean of the other readers (r)': np.mean([np.corrcoef(dur(n, i), np.mean([dur(o, i) for o in others], 0))[0, 1] for i in I]), 'height from sentence to sentence, SD': np.std([np.nanmean(S[n][i]['y']) for i in I]), 'speed from sentence to sentence, SD': np.std([S[n][i]['speed'] for i in I]), 'tune like the next one, r': measures([S[n][i] for i in I])['tune like the next one, r']}
    A = {n: of(n, [o for o in R if o != n]) for n in R}
    for w in ('woman', 'man'):
        b = [(lambda v: {k: np.mean([x[k] for x in v]) for k in v[0]})([of(f'{w}-{f}', [o for o in R if o != n]) for n in R]) for f in ('now', 'rhythm')]; print(f'\n{w}, readers: all {len(R)}\n{"":56s}     now     new |     5 %    25 %    50 %    75 %    95 %')
        for k in b[0]: show(w, k, [A[n][k] for n in R], float(b[0][k]), float(b[1][k]))
json.dump(O, open(out, 'w'), indent=0)
