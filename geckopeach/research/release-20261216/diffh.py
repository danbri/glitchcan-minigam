import json,sys
A,B,j=sys.argv[1],sys.argv[2],sys.argv[3]
m=json.load(open(A+'/manifest.json'));S=m['sentences']
a=json.load(open(f'{A}/hyp-{j}.json'));b=json.load(open(f'{B}/hyp-{j}.json'))
for v in a:
  for c in a[v]:
    for i,(x,y) in enumerate(zip(a[v][c],b[v][c])):
      if x!=y: print(f'{v[0]} {c[:3]} {i:2d} {x}  =>  {y}')
