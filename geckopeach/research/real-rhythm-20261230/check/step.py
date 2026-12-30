import sys,json,numpy as np; from ft import load
K=json.load(open('pick.json')); R={x['id']:x for x in load('pick.pkl')}; X={}
for f in sys.argv[1:]:
    for x in load(f): X.setdefault(x['reader'],{})[x['id']]=x
def f(x):
    v=x['v']; s=np.flatnonzero(v[:,1]>0); a=s[-1] if len(s) else len(v)-1; return len(v)-1-a, v[-1,2]-v[a,2], v[a,2]-np.nanmean(v[:a,2]) if a else np.nan
for part in('dev','test'):
  I=[i for i in R if K[i][0]=='yesno' and K[i][1].startswith(part)]
  for n,D in [('readers',R)]+list(X.items()):
    q=[f(D[i]) for i in I if i in D]; a=np.array([z[1] for z in q if z[0]>0]); b=np.array([z[2] for z in q]); print(part,n.ljust(13),'syllables after the last strong vowel: n',len(a),'last less last strong, middle %.1f (%.1f %.1f)'%tuple(np.nanquantile(a,[.5,.25,.75])),'| last strong less all before %.1f (%.1f %.1f)'%tuple(np.nanquantile(b,[.5,.25,.75])))
