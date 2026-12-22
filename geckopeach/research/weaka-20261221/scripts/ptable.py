"""f0 of a medial "a" re the last vowel of the word before it (relmeas.py f0rel, st), medians by the previous phone's group
(VLS /p t k ch/, VFR /v dh z zh/, DN /d n/, V vowel, other) and by the previous word: content (c) or function (f).
  python3 -I ptable.py <r-*.json> ...     Record: docs/geckopeach-weaka-20261221.md."""
import sys, json, os, numpy as np
FW = set('a an the of to in on at for with and or but is was are were be been it its he she his her they them their we you i my me by as from that this had has have not so if than then there no do did all one any'.split())
G = ['VLS', 'VFR', 'DN', 'V', 'other']
print('| run | ' + ' | '.join(f'{g} {k}' for g in G for k in 'cf') + ' | all c |'); print('|' + '---|' * (2 * len(G) + 2))
for f in [a for a in sys.argv[1:] if a.endswith('.json')]:
    R = [r for r in json.load(open(f)) if r['w'] == 'a' and r.get('f0rel') is not None]
    cells = []
    for g in G:
        for fn in (False, True):
            x = [r['f0rel'] for r in R if (r['grp'] if r['grp'] in G[:4] else 'other') == g and (r['pword'] in FW) == fn]
            cells.append(f'{np.median(x):+.1f} ({len(x)})' if x else '')
    x = [r['f0rel'] for r in R if r['pword'] not in FW]
    print(f'| {os.path.basename(f)[:-5]} | ' + ' | '.join(cells) + f' | {np.median(x):+.1f} ({len(x)}) |')
