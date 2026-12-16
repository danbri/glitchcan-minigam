import json,sys,glob,os
d=sys.argv[1]; M=json.load(open(d+'/manifest.json'))
for f in sorted(glob.glob(d+'/hyp-*.json')):
  H=json.load(open(f)); j=os.path.basename(f)[4:12]
  for k,s in enumerate(M['sentences']):
    print(f'== {j} | {s}')
    for v in M['voices']:
      print(f'   {v:12s} ' + ' || '.join(H[v][c][k] for c in H[v]))
