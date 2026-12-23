"""python3 -I utmos_table.py <utmos.jsonl>: means and paired differences (SE over sentences) of sentences that have all steps."""
import json, sys
import numpy as np
V = {}
for l in open(sys.argv[1]): r = json.loads(l); V.setdefault(r['i'], {})[r['c']] = r['v']
C = ['raw-rec', 'rec', 'src', 'env', 'eng', 'pros', 'live']; V = [v for v in V.values() if all(c in v for c in C)]; A = {c: np.array([v[c] for v in V]) for c in C}; se = lambda x: x.std(ddof=1) / len(x) ** .5
print(f'{len(V)} sentences\n\n| step | UTMOS22 (SE) | difference from the control, paired (SE) |\n|---|---|---|')
for c in C: d = A[c] - A['rec']; print(f"| {c} | {A[c].mean():.2f} ({se(A[c]):.2f}) | {d.mean():+.2f} ({se(d):.2f}) |")
