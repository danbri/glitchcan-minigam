"""The table of ../groups.md: python3 short.py <scores.json>.  Gain as a part of the whole loss, % (A; B); * = over the time by lot (control 3; bands: over the mean of the other two) by 2 standard errors, - = under it."""
import sys, numpy as np; f = sys.argv[1]; sys.argv = ['table.py', f]; import table as t
N = dict(strong='vowels strong', weak='vowels weak', nasal='nasals', lrwy='L R W Y', vhiss='voiced hisses', hiss='hisses without voice', closure='stops, closure', release='stops, release', edge='first and last 60 ms of voice', change='changes, 50 ms', steady='steady parts', loud='loud voice', soft='weak voice', low='under 1 kHz (voiced)', mid='1 to 3.5 kHz', high='over 3.5 kHz')
for w in ('man', 'woman'):
    L = {m: t.loss(w, m).mean() for m, _ in t.K}; print(f'\n**{w}**: loss UTMOS22 %.3f, NISQA %.3f, near frame %.1f\n\n| group | time | UTMOS22 A; B | NISQA A; B | near frame A; B |\n|---|---|---|---|---|' % tuple(L[m] for m, _ in t.K))
    for g in N:
        c = []
        for m, _ in t.K:
            q = []
            for d in 'AB': o = t.ms(t.over(w, d, g, m)); q.append('%.0f%s' % (100 * t.gain(w, d, g, m).mean() / L[m], ' *' if o[0] > 2 * o[1] else ' -' if o[0] < -2 * o[1] else ''))
            c.append('**' + '; '.join(q) + '**' if all('*' in v for v in q) else '; '.join(q))
        print(f'| {N[g]} | %.0f %% | ' % (100 * t.share(w, g)) + ' | '.join(c) + ' |')
