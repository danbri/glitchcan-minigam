import pickle,numpy as np
R=pickle.load(open('jit.pkl','rb'))
def det(l,h=5):  # rest against a local parabola (own point left in)
    n=len(l);o=np.zeros(n)
    for k in range(n):
        a=max(0,min(k-h,n-2*h-1));z=np.arange(a,min(n,a+2*h+1))-k;p=np.polyfit(z,l[a:a+len(z)],2);o[k]=l[k]-p[2]
    return o
E=[];M=[]
for i,r in R:
    if len(r)<14: continue
    l=np.log(r[:,1]);e=det(l);n=len(l);k=np.arange(n);E.append(e);M.append(np.stack([12*np.log2(1/r[:,1]/100),r[:,2],np.minimum(k,n-1-k),n-1-k,k,np.gradient(l)],1))
e=np.concatenate(E);m=np.concatenate(M);print(len(e),'rest: sd %.3f%% median|e| %.3f%% kurtosis %.1f'%(100*e.std(),100*np.median(abs(e)),((e/e.std())**4).mean()))
c=lambda E,l,f=lambda v:np.clip(v,-.03,.03):np.mean(np.concatenate([f(q[:-l])*f(q[l:]) for q in E]))/np.mean(np.concatenate([f(q)**2 for q in E]))
print('autocorrelation 1..6',[round(c(E,l),2) for l in range(1,7)])
# the same treatment of white noise and of brown noise, for comparison
rg=np.random.default_rng(0);
for nm,mk in (('white in T',lambda n:rg.normal(size=n)*.01),('white in instants',lambda n:np.diff(rg.normal(size=n+1))*.007),('walk',lambda n:np.cumsum(rg.normal(size=n))*.004)):
    Q=[det(mk(len(q))) for q in E]; print(nm,'sd',round(100*np.concatenate(Q).std(),3),[round(c(Q,l),2) for l in range(1,7)])
s=lambda k:'n %5d  med|e| %.3f%%  sd(clip3%%) %.3f%%'%(k.sum(),100*np.median(abs(e[k])),100*np.clip(e[k],-.03,.03).std())
for lo,hi in ((-12,-2),(-2,0),(0,2),(2,4),(4,6),(6,8),(8,20)): print('pitch st',lo,hi,s((m[:,0]>=lo)&(m[:,0]<hi)&(m[:,2]>=4)))
for a,b in ((.8,.9),(.9,.95),(.95,.98),(.98,.99),(.99,1)): print('corr',a,b,s((m[:,1]>=a)&(m[:,1]<b)))
for j in (0,1,2,3,5,8): print('from start',j,s(m[:,4]==j),' from end',s(m[:,3]==j))
