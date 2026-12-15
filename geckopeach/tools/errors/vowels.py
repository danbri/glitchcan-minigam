"""Vowel confusions that both judges make, by voice, with the words (needs <dir>/errors.json from classes.py).
  python3 -I geckopeach/tools/errors/vowels.py <dir>        Method: the geckopeach skill, "Stressed vowels"."""
import json, sys, os, collections
rows = json.load(open(os.path.join(sys.argv[1], 'errors.json')))
J = ['whisper-small', 'parakeet-tdt']
err = lambda r, j: r[j][0] in ('del', 'sub')
V = [r for r in rows if r['cls'].startswith('vowel')]
N = collections.Counter((r['p'], r['cls']) for r in V)
P = collections.Counter(); W = collections.defaultdict(list); E = collections.Counter()
for r in V:
    if not all(err(r, j) for j in J): continue
    E[(r['p'], r['cls'], r['v'])] += 1
    a = r['whisper-small']; b = r['parakeet-tdt']
    ha = a[1][0].rstrip('012') if a[0] == 'sub' else 'del'
    hb = b[1][0].rstrip('012') if b[0] == 'sub' else 'del'
    k = (r['p'], ha, r['cls'][6:]); P[(k, r['v'])] += 1; W[k].append(f"{r['w']}({r['v'][0]}{r['c'][0]}{'' if ha == hb else '/P:' + hb})")
print('| ref | heard (Whisper) | stress | man | woman | words (m/w, c/t; P: Parakeet when different) |\n|---|---|---|---|---|---|')
tot = collections.Counter()
for k in sorted(W, key=lambda k: -len(W[k])):
    print(f'| {k[0]} | {k[1]} | {k[2]} | {P[(k, "man")]} | {P[(k, "woman")]} | {", ".join(W[k])} |')
print('\n| vowel | class | tokens | both err man | woman |\n|---|---|---|---|---|')
for (p, c), n in sorted(N.items(), key=lambda x: -(E[(x[0][0], x[0][1], 'man')] + E[(x[0][0], x[0][1], 'woman')])):
    print(f'| {p} | {c[6:]} | {n} | {E[(p, c, "man")]} | {E[(p, c, "woman")]} |')
