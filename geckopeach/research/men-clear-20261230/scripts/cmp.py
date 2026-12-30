import os; H = os.path.dirname(os.path.abspath(__file__))
import json,sys,numpy as np; sys.path.insert(0,H+'/../../real-readers-20261229/scripts/check'); from score import words,dist
T=json.load(open(sys.argv[1])); 
def E(a):
    f,n=a.split(':'); R=json.load(open(f))[n]; return {c:np.array([dist(words(T[i]),words(R[c][i])) for i in T]) for c in R}
for a in sys.argv[2:]:
    o,w=a.split('='); x,y=E(o),E(w); d=sum(y[c]-x[c] for c in x if c!='clear 0'); n=sum(len(words(t)) for t in T.values()); k=len([c for c in x if c!='clear 0'])
    print('%-46s clear %d -> %d; noise %d -> %d (%+.1f %%, se %.1f)  '%(a,x['clear 0'].sum(),y['clear 0'].sum(),sum(x[c].sum() for c in x if c!='clear 0'),sum(y[c].sum() for c in x if c!='clear 0'),100*d.sum()/n/k,100*d.std(ddof=1)*len(d)**.5/n/k),' '.join('%s %+d'%(c,(y[c]-x[c]).sum()) for c in x if c!='clear 0'))
