"""The table of hear.py: repaired words that the recognisers write, old and new; names apart; the other words of the same sentences as control.   python3 -I heard.py <heard.json> <texts.json> <changed.json> [list]
A word is right if its letters are in the answer, without spaces (so "passer by" is "passerby"); -ise = -ize, -our = -or."""
import json, re, sys, random
H, T, C = (json.load(open(f)) for f in sys.argv[1:4]); random.seed(3)
def flat(s): s = re.sub(r"[^a-z0-9 ]", '', s.lower().replace('-', ' ').replace('’', "'")); s = re.sub(r'is(e|ed|ing)\b', r'iz\1', s); return re.sub(r'our\b', 'or', s)
letters = lambda s: flat(s).replace(' ', '')
ears = list(next(iter(H.values()))); persons = sorted({k.split()[1] for k in H}); rows = []
for k, a in H.items():
    v, who, i = k.split()
    for e in ears:
        got = letters(a[e]); own = set(C[i])
        for w in own: rows.append((v, who, i, e, 'name' if w[0].isupper() else 'word', w, letters(w) in got))
        for w in set(re.findall(r"[A-Za-z']{4,}", T[i])) - own: rows.append((v, who, i, e, 'other', w, letters(w) in got))
def part(v, kind, use, e=None, who=None): x = [r[6] for r in rows if r[0] == v and r[4] == kind and r[2] in use and (not e or r[3] == e) and (not who or r[1] == who)]; return 100 * sum(x) / max(1, len(x)), len(x)
ids = sorted(T)
def line(name, kind, **q):
    o, n = part('old', kind, ids, **q), part('new', kind, ids, **q)
    D = sorted(part('new', kind, z, **q)[0] - part('old', kind, z, **q)[0] for z in ([random.choice(ids) for _ in ids] for _ in range(1)))
    b = []
    for _ in range(400):
        z = [random.choice(ids) for _ in ids]; g = lambda v: [r[6] for i in z for r in by[v, kind, i] if (not q.get('e') or r[3] == q['e']) and (not q.get('who') or r[1] == q['who'])]
        x, y = g('old'), g('new')
        if x: b.append(100 * (sum(y) - sum(x)) / len(x))
    m = sum(b) / len(b); se = (sum((x - m) ** 2 for x in b) / len(b)) ** .5
    print(f'| {name} | {o[0]:.0f} % | {n[0]:.0f} % | {n[0] - o[0]:+.1f} ({se:.1f}) | {o[1]} |')
by = {(v, k, i): [] for v in ('old', 'new') for k in ('word', 'name', 'other') for i in ids}
for r in rows: by[r[0], r[4], r[2]].append(r)
print('| | before | after | difference (SE) | answers |\n|---|---|---|---|---|')
line('repaired words', 'word'); [line('- ' + e, 'word', e=e) for e in ears]; [line('- ' + p, 'word', who=p) for p in persons]; line('repaired names', 'name'); line('other words of four letters or more', 'other')
if len(sys.argv) > 4:
    for i in ids:
        for w in C[i]:
            f = lambda v: ''.join(str(int(r[6])) for r in rows if r[0] == v and r[2] == i and r[5] == w)
            print(i, w, f('old'), f('new'), '|', T[i][:60])
