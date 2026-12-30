import pickle,glob,sys,numpy as np
D=[d for f in sorted(glob.glob(sys.argv[1]+'/r*.pkl')) for d in pickle.load(open(f,'rb'))]; M=128; U=np.arange(-M,M)/M; w=.5+.5*np.cos(np.pi*U); A=[];hz=[];ld=[]
for d in D:
    t=d['line']; at=d['t']; T=np.gradient(t) if len(t)>1 else 0
    for r in np.unique(d['run']):
        i=np.flatnonzero(d['run']==r)
        for k in i[1:-1]:
            p=(t[k+1]-t[k-1])/2; A.append(np.interp((at[k]+U*p)*8000,np.arange(len(d['s'])),d['s'])*w); hz.append(1/p); ld.append(d['c'][k,0])
A=np.array(A);hz=np.array(hz);ld=np.array(ld);print(A.shape,A.std()); m=A.mean(0); 
for n,q in (('all',hz>0),('low',hz<150),('high',hz>=150),('low loud',(hz<150)&(ld>-.5))):
    B=A[q]; s=np.linalg.svd(B[:6000]-0*m,compute_uv=False)**2; c=np.cumsum(s)/s.sum(); print(n,q.sum(),'mean pulse',round((m**2).sum()/(B**2).sum(1).mean(),2),{k:round(c[k-1],3) for k in (1,4,8,16,24,32,48,64,96)})
