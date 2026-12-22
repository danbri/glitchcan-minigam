"""Choose the 30 prompts of the fit:  python3 -I fitset.py <bdl tokens> <sentences.json> <out.json> [n]
Greedy cover: each step adds the prompt that fills the cells best that have fewer than 6 tokens (/l r w y/ by position, each vowel with stress, places beside vowels, diphthongs, long vowels).
Only phone labels are used (no formant), so the choice does not know any value."""
import sys, json, os
import numpy as np
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure as M
rows = [r for r in M.load(sys.argv[1]) if 'k' not in r]; S = json.load(open(sys.argv[2])); n = int(sys.argv[4]) if len(sys.argv) > 4 else 30; C = {}
for r in rows:
    o = C.setdefault(r['s'], {}); st = (r['st'] or 0) > 0 and not r['f']
    ks = [(r['p'], r['pos'])] if r['p'] in M.GL else [(r['p'],), (r['p'], st)] + [(M.PL[q], 'nb') for q in (r['pv'], r['nx']) if q in M.PL] + ([('PL', M.PL[r['pv']], r['p'])] if r['pv'] in M.PL else [])
    for k in ks: o[k] = o.get(k, 0) + 1
W = lambda k: 3 if k[0] in M.GL else 2 if len(k) == 1 else .5 if k[0] == 'PL' else 1
have, pick = {}, []; words = {s['id']: len(s['text'].split()) for s in S}
g = lambda c: sum(W(k) * (min(have.get(k, 0) + v, 6) - min(have.get(k, 0), 6)) / (1 + have.get(k, 0)) for k, v in c.items())
while len(pick) < n:
    b = max((s for s in C if s not in pick), key=lambda s: (g(C[s]) / words[s] ** .7, s)); pick.append(b)
    for k, v in C[b].items(): have[k] = have.get(k, 0) + v
json.dump([s for s in S if s['id'] in pick], open(sys.argv[3], 'w'), indent=0)
print(n, 'prompts;', {'.'.join(map(str, k)): v for k, v in sorted(have.items(), key=str) if k[0] != 'PL'})
