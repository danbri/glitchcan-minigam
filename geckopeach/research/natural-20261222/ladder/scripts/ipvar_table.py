import json,numpy as np,sys
R=[json.loads(l) for l in open(sys.argv[1])]; b={}
for r in R: b[(r['i'][:-1],r['v'])]=r['llr']
for c in 'pt':
  for v in range(7):
    k=[i for (i,q) in b if q==v and i.split('-v')[0].endswith(c)]
    if k:
      x=np.array([b[i,v] for i in k]); d=x-np.array([b[i,0] for i in k]); print(c,'v%d'%v,len(k),'LLR %+.2f'%x.mean(),'heard as p %d'%(x>0).sum(),'change %+.2f +- %.2f'%(d.mean(),d.std(ddof=1)/len(d)**.5))
