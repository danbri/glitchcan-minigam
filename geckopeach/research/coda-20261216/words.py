import sys, json, os, collections
J = ['whisper-small', 'parakeet-tdt', 'moonshine-base', 'hubert-large']
# sentence index, ref word
T = [(1, 'glue'), (7, 'hogs'), (2, 'well'), (45, 'well'), (11, 'catch'), (36, 'books'), (32, 'week')]
for d in sys.argv[1:]:
  out = []
  for i, w in T:
    c = collections.Counter()
    for j in J:
      p = f'{d}/hyp-{j}.json'
      if not os.path.exists(p): continue
      H = json.load(open(p))
      for v in ['man', 'woman']:
        for cn in ['clean', 'tel']:
          ws = [x.strip('.,!?;:"\'').lower() for x in H[v][cn][i].split()]
          c['ok' if w in ws else 'x'] += 1
    out.append(f'{w}@{i} {c["ok"]}/{c["ok"]+c["x"]}')
  print(d, ' '.join(out))
