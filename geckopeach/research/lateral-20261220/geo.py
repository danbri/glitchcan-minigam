import json,sys,collections
# per fixed geometry: mean dB over frames of a class; vs shape-only per frame (research cf-shape.json)
d=json.load(open(sys.argv[1])); base=json.load(open(sys.argv[2]))
bm={(f['id'],f['f']):f['dB'] for f in base['frames']}
fr=d['frames']; g=collections.defaultdict(list); ar=collections.defaultdict(list)
b=[bm[(f['id'],f['f'])] for f in fr if (f['id'],f['f']) in bm]
print('frames',len(fr),'shape-only mean',round(sum(b)/len(b),3),'best-per-frame',round(sum(f['dB'] for f in fr)/len(fr),3))
for f in fr:
  for u,l,db,a in f['grid']: g[(u,l)].append(db); ar[(u,l)].append(a)
rows=sorted(g, key=lambda k: sum(g[k])/len(g[k]))
for k in rows:
  a=sorted(ar[k]); print(k, round(sum(g[k])/len(g[k]),3), 'median area', a[len(a)//2])
