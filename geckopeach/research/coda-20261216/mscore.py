import sys, json, os
sys.path.insert(0, os.environ['REPO'] + '/geckopeach')
from harness.text import normalise, edits
d = sys.argv[1]; m = json.load(open(d + '/manifest.json'))
for j in sys.argv[2:]:
  p = f'{d}/hyp-{j}.json'
  if not os.path.exists(p): continue
  h = json.load(open(p)); print(j)
  for k in h:
    print('  %-12s' % k, *[sum(edits(normalise(s), normalise(h[k][c][i])) for i, s in enumerate(m['sentences'])) for c in ['clean', 'tel']])
