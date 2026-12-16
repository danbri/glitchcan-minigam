import sys, json, os
sys.path.insert(0, os.environ['REPO'] + '/geckopeach')
from harness.text import normalise, edits
A, B, j = sys.argv[1:4]; vs = sys.argv[4].split(',') if len(sys.argv) > 4 else ['man', 'woman']
M = json.load(open(A + '/manifest.json'))['sentences']
HA = json.load(open(f'{A}/hyp-{j}.json')); HB = json.load(open(f'{B}/hyp-{j}.json'))
for v in vs:
  for c in ['clean', 'tel']:
    for i, s in enumerate(M):
      a, b = HA[v][c][i], HB[v][c][i]
      ea, eb = edits(normalise(s), normalise(a)), edits(normalise(s), normalise(b))
      if ea != eb: print(f'{v[0]} {c[0]} {i:2d} {eb-ea:+d} | {a} || {b}')
