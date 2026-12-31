"""Rules 2 to 4 and 6 of ../../lift.md from the file of check/scripts/ours.py.   python3 table.py <ours.json> <texts.json> [person]"""
import json, sys, numpy as np; O = json.load(open(sys.argv[1])); T = json.load(open(sys.argv[2])); new = sys.argv[3] if len(sys.argv) > 3 else 'womanask3'; P = [new, 'womanask2', 'womanask', 'womandrift']
usual = {p: np.median([O[p][i]['loud'] for i in T if i[0] == 's']) for p in P}; print('usual loudness', {p: round(float(v), 1) for p, v in usual.items()})
g = lambda p, I, m: np.array([np.nan if O[p][i][m] is None else O[p][i][m] for i in I], float); f = lambda v: '/'.join('%.1f' % x for x in v)
for name, k in (('set 1', 'a'), ('set 2', 'b'), ('sets 1 and 2', 'ab')):
    I = [i for i in T if i[0] in k and i in O[new]]
    if not I: continue
    print(f'\n{name} ({len(I)} texts), order: ' + ', '.join(P)); L = {p: g(p, I, 'loud') for p in P}
    print('  loudness less the usual, middle', f(np.median(L[p]) - usual[p] for p in P), '| softest tenth', f(np.percentile(L[p], 10) - usual[p] for p in P))
    print('  more than 2 dB under womandrift', '/'.join(str(int((L[p] < L['womandrift'] - 2).sum())) for p in P), [(T[i], round(x, 1)) for i, x in zip(I, L[new] - L['womandrift']) if x < -2])
    print('  go up by 2 (Praat)', '/'.join(str(int((g(p, I, 'pup') >= 2).sum())) for p in P), 'not:', [(T[i], O[new][i]['pup'] and round(O[new][i]['pup'], 1)) for i in I if not (O[new][i]['pup'] or 0) >= 2])
    for q in ('womanask2', 'womanask'): d = L[new] - L[q]; h = g(new, I, 'pend') - g(q, I, 'pend'); print(f'  less {q}: loudness, mean %+.2f (%.2f) dB, from %+.1f to %+.1f; end over the middle %+.1f; clear change (2.5 dB or 3 semitones) %d; same samples %d; softer by 1.5: %s' % (d.mean(), d.std(ddof=1) / len(d) ** .5, d.min(), d.max(), np.nanmean(h), int(((d >= 2.5) | (h >= 3)).sum()), sum(O[new][i]['hash'] == O[q][i]['hash'] for i in I), [(T[i], round(x, 1)) for i, x in zip(I, d) if x < -1.5]))
    d = L['womanask2'] - L['womanask']; print('  womanask2 less womanask %+.2f dB' % d.mean(), '| end over her usual pitch, middle and 90 %', ', '.join('%.1f %.1f' % tuple(np.nanpercentile(g(p, I, 'over'), [50, 90])) for p in P)); print('  largest gains:', sorted([(round(x, 1), T[i]) for i, x in zip(I, L[new] - L['womanask'])], reverse=True)[:8])
print('\nother samples than womanask outside of the sets:', [(i, T[i][:40]) for i in T if i[0] not in 'ab' and i in O[new] and O[new][i]['hash'] != O['womanask'][i]['hash']], '| same samples outside:', sum(O[new][i]['hash'] == O['womanask'][i]['hash'] for i in T if i[0] not in 'ab' and i in O[new]))
