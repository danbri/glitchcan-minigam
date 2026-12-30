"""Tables of ../groups.md from scores.json.   python3 table.py <scores.json> <controls|groups|bands|dose|sum|line> ...
Gains: A = ours with the teacher in the group, less ours; B = the teacher less the teacher with ours in the group. For near the sign is turned, so + is always better. Mean over the noises of a sentence first, then over the sentences; in brackets the standard error."""
import json, sys, numpy as np; R = json.load(open(sys.argv[1])); K = (('u', 'UTMOS22'), ('q', 'NISQA'), ('near', 'near')); G = 'strong weak nasal lrwy vhiss hiss closure release edge change steady loud soft'.split()
def val(w, f, m):
    """f(conditions of one noise) -> number, mean over the noises, one value for each sentence"""
    o = {}
    for i, N in R[w].items():
        v = []
        for k, C in N.items():
            try: v.append(f(lambda c: C[c][m]))
            except KeyError: pass
        if v: o[i] = np.mean(v)
    return np.array([o[i] for i in sorted(o)])
def sec(w, c): return np.mean([np.mean([C[c]['sec'] for C in N.values() if c in C]) for N in R[w].values() if any(c in C for C in N.values())])
ms = lambda v: (v.mean(), v.std(ddof=1) / len(v) ** .5) if len(v) > 1 else (np.nan, np.nan); s_ = lambda m: -.1 if m == 'near' else 1.; pr = lambda v, m: '%+.3f (%.3f)' % ms(v)
def gain(w, d, g, m, by='-'):
    s = -1. if m == 'near' else 1.
    if g == 'steady': return val(w, (lambda c: s * (c('B' + by + 'change') - c('O'))) if d == 'A' else (lambda c: s * (c('T') - c('A' + by + 'change'))), m)
    return val(w, (lambda c: s * (c('A' + by + g) - c('O'))) if d == 'A' else (lambda c: s * (c('T') - c('B' + by + g))), m)
def loss(w, m): s = -1. if m == 'near' else 1.; return val(w, lambda c: s * (c('T') - c('O')), m)
def over(w, d, g, m):
    if g in ('low', 'mid', 'high'):
        a = {b: gain(w, d, b, m) for b in ('low', 'mid', 'high')}; return a[g] - sum(a[b] for b in a if b != g) / 2
    s = -1. if m == 'near' else 1.; g2 = 'change' if g == 'steady' else g; p = ('A' if d == 'A' else 'B') if g != 'steady' else ('B' if d == 'A' else 'A'); q = 1. if d == 'A' else -1.; return val(w, lambda c: s * q * (c(f'{p}-{g2}') - c(f'{p}~{g2}')), m)
def share(w, g): t = sec(w, 'speech'); return ((t - sec(w, 'A~change')) if g == 'steady' else sec(w, ('A-' if g in ('low', 'mid', 'high') else 'A~') + g)) / t
for what in sys.argv[2:]:
    for w in R:
        n = {m: len(loss(w, m)) for m, _ in K}; print('==', what, w, 'sentences', n)
        if what == 'controls':
            for m, l in K:
                if not n[m]: continue
                s = -1. if m == 'near' else 1.; print(l, 'teacher %.3f, ours %.3f, loss' % (val(w, lambda c: c('T'), m).mean(), val(w, lambda c: c('O'), m).mean()), pr(loss(w, m), m), '| c1 late', pr(val(w, lambda c: s * (c('c1-late') - c('T')), m), m), '| c2 change, strong (against the mean of the two noises)', *[pr(val(w, lambda c: s * (c('c2-' + g) - (c('O') + c('O2')) / 2), m), m) for g in ('change', 'strong')], '| one noise against another, SD %.3f' % (val(w, lambda c: c('O') - c('O2'), m).std() / 2 ** .5))
        if what == 'line': # gain by lot against the time
            for m, l in K:
                if not n[m]: continue
                L = loss(w, m).mean()
                for d in 'AB': print(l, d, ' '.join('%.0f%%:%.0f%%' % (100 * share(w, g), 100 * gain(w, d, g, m, '~').mean() / L) for g in sorted(G, key=lambda g: share(w, g))))
        if what in ('groups', 'bands'):
            for g in (G if what == 'groups' else ('low', 'mid', 'high')):
                t = share(w, g); T = t * sec(w, 'speech'); r = '%-8s time %2.0f %%' % (g, 100 * t)
                for m, l in K:
                    if not n[m]: continue
                    for d in 'AB': v = gain(w, d, g, m); o = ms(over(w, d, g, m)); r += ' | %s %s %s %+.3f/s over lot %+.3f (%.1f)%s' % (l, d, pr(v, m), v.mean() / T, o[0], o[0] / o[1], '*' if o[0] > 2 * o[1] else '-' if o[0] < -2 * o[1] else ' ')
                print(r)
        if what == 'dose':
            for m, l in K:
                if not n[m]: continue
                s = -1. if m == 'near' else 1.; L = loss(w, m); print(l, 'loss', pr(L, m), '| cost of mixing (c4) dose, plain', *[pr(val(w, lambda c: s * (c('c4-' + q) - (c('O') + c('O2')) / 2), m), m) for q in ('dose', 'plain')])
                for q in ('dose', 'plain'): print('   ', q, ' '.join('%s: %.0f %% (%.0f)' % (k, 100 * v.mean() / L.mean(), 100 * ms(v)[1] / L.mean()) for k in ('0.25', '0.5', '0.75', '0.9') for v in [val(w, lambda c: s * (c(q + k) - c('O')), m)] if len(v)))
        if what == 'sum': # do the sounds add up?
            for m, l in K:
                if n[m]: print(l, 'loss %.3f; sum of the 8 sorts of sounds A %.3f, B %.3f' % (loss(w, m).mean(), *[sum(gain(w, d, g, m).mean() for g in G[:8]) for d in 'AB']))
        if what == 'one': # control 5: one cut in the middle of the sentence; what of the loss is back with the teacher in one half, against the mean of the changes by lot with 40 to 60 % of the time
            for m, l in K:
                if not n[m]: continue
                s = -1. if m == 'near' else 1.; q = loss(w, m); a, b = (val(w, lambda c: s * (c(k) - c('O')), m) for k in ('c5-first', 'c5-last')); many = np.mean([gain(w, 'A', g, m, '~').mean() for g in ('change', 'loud', 'soft')] + [val(w, lambda c: s * (c('B~change') - c('O')), m).mean()]) / loss(w, m).mean()
                if len(a): print(l, len(a), 'sentences; teacher in the first half %.0f %% (%.0f), in the last half %.0f %% (%.0f), mean %.0f %%; many changes by lot, half of the time: %.0f %%' % (*[100 * v / q.mean() for u in (a, b) for v in ms(u)], 50 * (a.mean() + b.mean()) / q.mean(), 100 * many))
