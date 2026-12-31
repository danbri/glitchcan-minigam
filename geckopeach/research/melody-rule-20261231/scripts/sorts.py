"""Which faults of p are errors of the mean?   python3 sorts.py <measures json> <name of the full correction>      ../README.md, section 2"""
import json, sys; J = json.load(open(sys.argv[1])); a = sys.argv[2]; n = {}
print('| | measure | readers: 5 %, middle, 95 % | `p` | repaired | sort |\n|---|---|---|---|---|---|')
for k, v in J.items():
    if not isinstance(v, dict) or 'likeness' in k: continue
    r = v['range']; out = lambda x: max(r[0] - x, x - r[4], 0)
    if out(v['p']) == 0:
        if out(v[a]) > 0: print('new fault', k, v[a], r)
        continue
    s = 'mean' if out(v[a]) == 0 else 'part' if out(v[a]) <= out(v['p']) / 2 else 'variety'; n[s] = n.get(s, 0) + 1; print(f"| {'woman' if k[0] == 'F' else 'man'} | {k[2:]} | {r[0]:.2f}, {r[2]:.2f}, {r[4]:.2f} | {v['p']:.2f} | {v[a]:.2f} | {s} |")
print(n)
