"""The rule for the limits of the fit (README.md, "Rule for the limits"), applied to targets.json:  python3 -I limits.py ../targets.json limits.json
Numbers that were added after the plan (ADDED) cannot become limits."""
import json, sys
T = json.load(open(sys.argv[1])); ADDED = ('glide.within', 'ctx.stressed'); C = []
def group(k): h = k.split('.')[0]; return dict(glide='glides', vowel='vowel space', space='vowel space', ctx='context', speed='speed and time', long='movement inside vowels', diph='movement inside vowels', stress='movement inside vowels').get(h)
for k, r in T['numbers'].items():
    q = r['fit']; g = group(k)
    if k.startswith(ADDED) or not g or not r['to_nearest8'] or r['tracker_error'] is None or not r['sd']: continue
    if abs(r['tracker_error']) >= abs(r['to_nearest']) / 4 or not q['to_nearest'] or not q['se'] or abs(q['to_nearest']) <= 2 * q['se'] or q['to_nearest'] * r['to_nearest'] < 0: continue
    C.append((abs(r['to_nearest']) / r['sd'], k, g))
C.sort(reverse=True); n = {}; L = []
for z, k, g in C:
    if len(L) < 4 and n.get(g, 0) < 2: L.append(k); n[g] = n.get(g, 0) + 1
json.dump(dict(limits=L, candidates=[[k, g, round(z, 2)] for z, k, g in C]), open(sys.argv[2], 'w'), indent=0)
for z, k, g in C[:45]: r = T['numbers'][k]; print(f"{'LIMIT ' if k in L else '      '}{k:26} {g:24} {z:6.1f} SD  engine {r['engine']} men {min(r['men'].values())}..{max(r['men'].values())}  fit {r['fit']['engine']}+-{r['fit']['se']} {r['fit']['lo']}..{r['fit']['hi']}")
print(len(C), 'candidates of', len(T['numbers']))
