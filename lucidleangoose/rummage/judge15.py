"""The fixed limits of docs/people-body/dance.md against the tables of a network. judge15.py label=folder [...]. The folder has table-*, strides-*, leans-*, spin-* and still.txt of dance-wide.sh. "X" marks a value over its limit; "?" a value that is not there."""
import re, sys, os
SETS = ('page', 'practice', 'app')
def read(folder, name): p = f'{folder}/{name}'; return open(p).read() if os.path.exists(p) else ''
def num(r, s): m = re.search(r, s); return float(m[1]) if m else None
def kind(s, k): return next((l for l in s.splitlines() if re.match(rf'  {k} +\d+ s ', l)), '')
def rules(folder):
    out = []
    def add(name, f, ok, text): out.append((name, [f(i, m) for i, m in enumerate(SETS)], ok, text))
    T = {m: read(folder, f'table-{m}.txt') for m in SETS}; R = {m: read(folder, f'strides-{m}.txt') for m in SETS}; L = {m: read(folder, f'leans-{m}.txt') for m in SETS}; P = {m: read(folder, f'spin-{m}.txt') for m in SETS}
    add('falls, tables (42)', lambda i, m: num(r'falls (\d+)', T[m]), lambda v, i: v == 0, '0'); add('falls, lean test (168)', lambda i, m: num(r'falls (\d+)', L[m]), lambda v, i: v == 0, '0')
    add('dances over 10 deg back (168)', lambda i, m: num(r'over 10 deg back: (\d+)', L[m]), lambda v, i: v <= 1, '1'); add('lean, 95 % of the dances', lambda i, m: num(r'95 % of the dances under ([\d.]+)', L[m]), lambda v, i: v <= 8, '8'); add('lean, greatest', lambda i, m: num(r'greatest ([\d.]+),', L[m]), lambda v, i: v <= 20, '20')
    add('longest time over 10 deg (s)', lambda i, m: max([float(x) for x in re.findall(r'for ([\d.]+) s, greatest', L[m])] or [0.0]) if L[m] else None, lambda v, i: v <= .5, '0.5')
    add('time over 5 deg back (%)', lambda i, m: num(r'over 5 deg in ([\d.]+) %', T[m]), lambda v, i: v <= 5, '5')
    add('bounce, share', lambda i, m: num(r'share ([\d.]+)', kind(R[m], 'all')), lambda v, i: v >= (.42, .37, .42)[i], '.42 .37 .42'); add('hips up and down (cm)', lambda i, m: num(r'hips up and down ([\d.]+)', kind(R[m], 'all')), lambda v, i: v >= (1.5, 1.3, 1.5)[i], '1.5 1.3 1.5')
    for k, least in (('low groove', 12), ('step touch', 12), ('chest and shoulders', 8), ('tall and easy', 0)): add(f'step that travels, {k}', lambda i, m, k=k: num(r'middle step that travels +([\d.]+)', kind(R[m], k)), lambda v, i, least=least: v >= least, str(least) if least else 'none')
    add('middle height of the free foot (cm)', lambda i, m: num(r'90 % +[\d.]+ / +([\d.]+)', kind(R[m], 'all')), lambda v, i: v >= 3, '3'); add('from the start after 60 s (cm)', lambda i, m: num(r'after 60 s: .*farthest dance (\d+)', R[m]), lambda v, i: v < 60, '60')
    add('knees without the low groove (deg)', lambda i, m: num(r'without the low groove ([\d.]+)', T[m]), lambda v, i: v <= 22, '22'); add('knees, low groove (deg)', lambda i, m: num(r'low groove only ([\d.]+)', T[m]), lambda v, i: v <= 35, '35')
    add('slide over 60 N (cm in 16 beats)', lambda i, m: num(r'60 N: ([\d.]+)', T[m]), lambda v, i: v <= 2.5, '2.5'); add('loaded foot, 99 % (mm)', lambda i, m: num(r'loaded part of the sole 99 % ([\d.]+)', T[m]), lambda v, i: v < 3, '3'); add('loaded foot, greatest (mm)', lambda i, m: num(r'loaded part of the sole .*?greatest ([\d.]+) of', T[m]), lambda v, i: v <= 10, '10')
    add('steps in time (%)', lambda i, m: num(r'(\d+) % within 0.15 beat of it', T[m]), lambda v, i: v >= (73, 69, 61)[i], '73 69 61'); add('steps, other music (%)', lambda i, m: num(r'0.15 beat \d+ / \d+ / (\d+)', T[m]), lambda v, i: v <= 35, '35'); add('steps, half a beat off (%)', lambda i, m: num(r'0.15 beat \d+ / (\d+)', T[m]), lambda v, i: v <= 35, '35')
    add('bounce with other music', lambda i, m: num(r'bounce [\d.]+ / [\d.]+ / ([\d.]+)', T[m]), lambda v, i: v <= .1, '.10'); add('hands together in step touch', lambda i, m: num(r'step touch ([+-][\d.]+)', T[m]), lambda v, i: v < .3, '.3'); add('phrases that differ (%)', lambda i, m: num(r'\(over 0.8\) (\d+)', T[m]), lambda v, i: v >= 40, '40'); add('both knees straight in 4 beats (%)', lambda i, m: num(r'under 12 deg at least once in (\d+)', T[m]), lambda v, i: v >= 95, '95'); add('side bend, 95 % (deg)', lambda i, m: num(r'95 % ([\d.]+), worst', T[m]), lambda v, i: v <= 10, '10, look')
    G = read(folder, 'pushes.txt'); add('falls after pushes (252, page; live 6)', lambda i, m: num(r'a fall after (\d+)', G) if i == 0 else None, lambda v, i: v <= 6, '6')
    return out
A = [a.split('=', 1) for a in sys.argv[1:]]; every = [(n, rules(f)) for n, f in A]
print(f'{"page / practice / app":38}{"limit":14}' + ''.join(f'{n:26}' for n, _ in every)); bad = [0] * len(every)
for j, (name, _, ok, text) in enumerate(every[0][1]):
    line = f'{name:38}{text:14}'
    for q, (_, r) in enumerate(every):
        cells = []
        for i, v in enumerate(r[j][1]): x = v is not None and not ok(v, i); bad[q] += x; cells.append('?' if v is None else f'{v:g}' + ('X' if x else ''))
        line += f'{" / ".join(cells):26}'
    print(line)
print(f'{"values over a limit":52}' + ''.join(f'{b:<26}' for b in bad))
