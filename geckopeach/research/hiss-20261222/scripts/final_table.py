"""python3 final_table.py <levels dir> <voice=setting,...>: Markdown table of each voice: real mean and range, before the joint step (G), live on 2026-12-22, the setting."""
import json, sys
from levels import stat, ORDER
MEN, WOMEN = 'bdl rms aew p311 p334 p345 p360'.split(), 'slt clb lnh ljm'.split()
d = sys.argv[1]; L = lambda n: json.load(open(f'{d}/{n}.json')); C = {}
for vs in sys.argv[2].split(','):
    v, s = vs.split('='); R = [L(n) for n in (MEN if v == 'man' else WOMEN)]; names = [f'{v}-G', f'{v}-live', f'{v}-{s}']; D = [L(n) for n in names]
    print(f'\n**{v}** ({len(R)} real {"men" if v == "man" else "women"})\n\n| sound | real mean | real range | before joint step | live 2026-12-22 | {s} |\n|---|---|---|---|---|---|')
    for o in ORDER:
        if o == 'zh' or not all(o in r for r in R): continue
        m = [stat(r[o])[0] for r in R]; lo, hi = min(m), max(m); c = []
        for x in D:
            if not x.get(o): c.append('-'); continue
            q, e, n = stat(x[o]); c.append(f'{q:.1f} +- {e:.1f}' + (' **over**' if q > hi + .05 else ' under' if q < lo - .05 else ''))
        print(f'| {o} | {sum(m)/len(m):.1f} | {lo:.1f} to {hi:.1f} | ' + ' | '.join(c) + ' |')
