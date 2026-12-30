"""Yes-or-no questions: movement in the last vowel (last third less first third) and last vowel less the rest.  python3 rise.py <pick.json> <readers.pkl> <ours.pkl>"""
import sys,json,numpy as np; from ft import load
K=json.load(open(sys.argv[1])); R={x['id']:x for x in load(sys.argv[2])}; X={}
for f in sys.argv[3:]:
    for x in load(f): X.setdefault(x['reader'],{})[x['id']]=x
SEX={}
for r in {x['reader'] for x in R.values()}: SEX[r]='F' if np.nanmedian(np.concatenate([x['v'][:,2] for x in R.values() if x['reader']==r]))>12*np.log2(1.55) else 'M'
q=lambda a:' '.join('%5.1f'%v for v in np.nanquantile(a,[.1,.25,.5,.75,.9]))
for part in('dev.clean','test.clean',''):
  for kind in('yesno','wh','short'):
    if kind!='yesno': continue
    I=[i for i in R if K[i][0]==kind and part in K[i][1] and all(i in v for v in X.values())]
    for g,w in(('F','woman'),('M','man'),('FM','')):
        J=[i for i in I if SEX[K[i][2]] in g]; m=lambda D:np.array([D[i]['v'][-1,3] for i in J]); s=lambda D:np.array([D[i]['v'][-1,4] for i in J])
        if kind=='yesno' or (part=='' and not w): len(J) and print(part.ljust(10),kind,g.ljust(2),len(J),'readers',q(m(R)),'len %.2f'%np.median(s(R)),'|','  '.join(f'{n} {q(m(D))}' for n,D in X.items() if n.startswith(w) ))
