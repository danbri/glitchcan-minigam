"""Markdown tables of table.json.  python3 -I report.py <table.json> > table.md"""
import json, sys
import numpy as np
R = json.load(open(sys.argv[1])); MEN = 'bdl rms aew p311 p334 p345 p360'.split()
f = lambda v: '-' if v is None else f'{v:.0f}' if abs(v) >= 100 else f'{v:.1f}' if abs(v) >= 10 else f'{v:.2f}'
def verdict(r, e='e_man'):
    q = r['eng'].get(e)
    if not q: return 'not decided (tokens)'
    if not q['side']: return 'inside'
    if r.get('aligner') and e == 'e_man': return 'aligner error: no fault at the planner\'s times'
    return ('robust FAULT' if r['robust'] else 'FAULT, not robust') if q['fault'] and e == 'e_man' else 'FAULT' if q['fault'] else 'outside'
def line(k):
    r = R[k]; e = r['eng']; g = lambda c: (f"{f(e[c]['v'])} ({e[c]['d']:+.1f})" if c in e else '-')
    return f"| {k} | " + ' | '.join(f(r['men'][c]) for c in MEN) + f" | {f(r['mean'])} | {f(r['sd'])} | {f(r['jmk'])} | {g('e_man')} | {g('e_man168')} | {g('e_old')} | {g('e_manV')} | {g('e_manF')} | {g('e_manP')} | {verdict(r)} |"
HEAD = '| measure | ' + ' | '.join(MEN) + ' | mean | SD | jmk | man (d) | man168 (d) | old man (d) | man, VCTK texts (d) | man, rate 1.35 (d) | man, planner\'s phone times (d) | verdict on man |\n|' + '---|' * 17
groups = {}
for k in R:
    if '@' not in k: groups.setdefault(k.split('.')[0], []).append(k)
if __name__ == '__main__':
    print('# All measures\n\nValues of the seven men, their mean and SD, the held-out man jmk, and the engine with its distance d in SD between men. Rule and names: README.md. "man" is the voice before the hiss repair of 2026-12-22, 16:39 UTC; phone times from PocketSphinx.\n')
    rf = sorted([k for k in R if R[k]['robust'] and '@' not in k], key=lambda k: -abs(R[k]['eng']['e_man']['d']))
    print(f'## Robust faults ({len(rf)}), largest distance first\n\n{HEAD}'); [print(line(k)) for k in rf]
    for g, ks in groups.items(): print(f'\n## {g}\n\n{HEAD}'); [print(line(k)) for k in ks]
