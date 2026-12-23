"""The old inner piece in the opening of the collar (the neck of the first mesh in the colour of the shirt). Grown from its middle; it ends where the surface folds sharply into the collar."""
from lib import *
from collections import defaultdict
def panel(P,T,part,fold=38.):
    key=np.unique(np.round(P*20).astype(int),axis=0,return_inverse=True)[1].ravel(); s=np.where((part[T[:,0]]==2))[0]; t=T[s]; k=key[t]; n=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]; c=P[t].mean(1)
    E=defaultdict(list); [E[tuple(sorted(e))].append(i) for i,(a,b,d) in enumerate(k) for e in ((a,b),(b,d),(d,a))]
    near=defaultdict(list); [(near[i].append(j),near[j].append(i)) for v in E.values() for i in v for j in v if i<j and n[i]@n[j]>np.cos(np.radians(fold))]
    q=np.where((c[:,1]>1430)&(c[:,1]<1470)&(np.abs(c[:,2]-3)<14)&(c[:,0]>0)&(n[:,0]>.3))[0]; start=[q[c[q,0].argmin()]]; seen=set(start)
    while start:
        i=start.pop()
        for j in near[i]:
            if j not in seen and c[j,1]>1395 and np.hypot(c[j,0]+15,c[j,2])<105: seen.add(j); start.append(j)
    return s[sorted(seen)]
if __name__=='__main__':
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    from matplotlib.collections import PolyCollection
    m=mesh(); P=m['pos']*1000; T=m['tri']; pt=m['part']; h=np.zeros(len(T),bool); h[panel(P,T,pt)]=1; print('triangles',h.sum(),'y',P[T[h]][:,:,1].min().round(),P[T[h]][:,:,1].max().round(),'x',P[T[h]][:,:,0].min().round(),P[T[h]][:,:,0].max().round())
    c=P[T].mean(1); r=(pt[T[:,0]]==2)&(c[:,1]>1380)&(abs(c[:,2])<110)&(c[:,0]>-40); fig,ax=plt.subplots(1,2,figsize=(16,8))
    for a,s in zip(ax,(np.where(r)[0],np.where(r&~h)[0])):
        Y=P[T[s]]; i=np.argsort(Y[:,:,0].mean(1)); a.add_collection(PolyCollection(np.stack([-Y[i][:,:,2],Y[i][:,:,1]],-1),facecolors=np.where(h[s[i]][:,None],[[1,.6,.4]],[[.5,.6,.9]]),edgecolors='k',linewidths=.2)); a.set_xlim(-100,100); a.set_ylim(1380,1530); a.set_aspect('equal')
    plt.tight_layout(); plt.savefig('panel.png',dpi=60)
