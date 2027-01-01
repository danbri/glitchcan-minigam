"""60 sentences with at least one repaired word that is not a name, by chance from set C.   python3 -I sixty.py <c.json> <c-old.json> <c-new.json> <out: texts.json> <out: changed.json>"""
import json, random, re, sys
T, O, N = (json.load(open(f)) for f in sys.argv[1:4]); R = random.Random(60); all_ = []
for t, o, n in zip(T, O, N):
    f = lambda r: [tuple(w[:2]) for p in r for w in p['words']]
    a, b = f(o), f(n)
    if len(a) != len(b) or len(t) > 130 or len(t) < 20: continue
    w = [x[0] for x, y in zip(a, b) if x[0] == y[0] and x[1] != y[1]]
    if any(x.islower() for x in w): all_.append((t, w))
R.shuffle(all_); print(len(all_)); pick = all_[:60]
json.dump({f'{i:02}': t for i, (t, _) in enumerate(pick)}, open(sys.argv[4], 'w'), indent=0); json.dump({f'{i:02}': w for i, (_, w) in enumerate(pick)}, open(sys.argv[5], 'w'))
for t, w in pick: print(w, t)
