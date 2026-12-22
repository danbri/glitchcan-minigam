import sys,json
import numpy as np
sys.argv=['x','woman']
import vstep as s, common as c
d=s.load('woman'); na=np.maximum(d['na'],1); print(d['n'])
for cl in (1,2,99):
    yc=np.clip(d['y'],-cl,cl)
    print(cl,['%g: %.2f (%.1f)'%(r,*s.held(d['X'],d['y'],yc,d['g'],r*na/na.mean(),na)) for r in (10,30,100,300,1000,3000)])
print('u',['%g: %.2f (%.1f)'%(r,*s.held(d['uX'],d['uy'],d['uy'],d['ui'],r*np.ones(len(na)),np.ones(len(na)))) for r in (3,10,30,100,300)])
m=np.load('/tmp/claude-0/s/771556418488/scratchpad/voices/man/d.npz'); KM=list(m['K']); X=m['X']; y=np.clip(m['y'],-2,2); nm=np.maximum(m['n_act'],1)
b=np.linalg.solve(X.T@X+np.diag(30*nm/nm.mean()),X.T@y); bm=np.array([b[KM.index(k)] if k in KM else 0 for k in d['K']])
def z(p,y,g):
    S=np.unique(g); q=np.array([(p[g==x]*y[g==x]).sum() for x in S]); return (p*y).sum()/(p**2).sum(), q.mean()/(q.std(ddof=1)/len(q)**.5)
print('man slopes on woman, all',z(d['X']@bm,d['y'],d['g']))
for q in 'abcd':
    a=np.array([c.part(k)==q for k in d['K']]); print(q,z(d['X'][:,a]@bm[a],d['y'],d['g']))
ub=np.linalg.solve(m['uX'].T@m['uX']+10*np.eye(len(KM)),m['uX'].T@m['uy']); um=np.array([ub[KM.index(k)] if k in KM else 0 for k in d['K']])
print('man utmos slopes on woman',z(d['uX']@um,d['uy'],d['ui']))
