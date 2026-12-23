"""The boot of shoes.py with fewer triangles and the same look: the upper by quadric edge collapse (pymeshlab), the sole with its rings and the best columns, and at each point the normal of the full boot."""
import numpy as np
from scipy.spatial import cKDTree

def smooth(P,T,part=None,step=.05):
    """Normals of the triangles, the same for points at one place (step, in the unit of P) and in one part."""
    q=np.floor(P/step+.5).astype(np.int64); q=q if part is None else np.c_[q,part]; k=np.unique(q,axis=0,return_inverse=True)[1].ravel()
    w=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); s=np.zeros((k.max()+1,3)); [np.add.at(s,k[T[:,i]],w) for i in range(3)]
    l=np.linalg.norm(s,axis=1); return (s/np.where(l>0,l,1)[:,None])[k]

def closest(Q,P,T,N):
    """Distance from each point of Q to the surface P, T, and the smooth normal there."""
    c=P[T]; _,I=cKDTree(c.mean(1)).query(Q,k=24); best=np.full(len(Q),1e9); nn=np.zeros_like(Q)
    for j in range(I.shape[1]):
        t=T[I[:,j]]; a,u,v=P[t[:,0]],P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]; w=Q-a; uu,vv,uv,wu,wv=[(x*y).sum(1) for x,y in ((u,u),(v,v),(u,v),(w,u),(w,v))]
        D=np.maximum(uu*vv-uv*uv,1e-9); s=np.clip((vv*wu-uv*wv)/D,0,1); r=np.clip((uu*wv-uv*wu)/D,0,1); k=np.maximum(s+r,1); s,r=(s/k)[:,None],(r/k)[:,None]
        d=np.linalg.norm(w-s*u-r*v,axis=1); g=d<best; best[g]=d[g]; nn[g]=((1-s-r)*N[t[:,0]]+s*N[t[:,1]]+r*N[t[:,2]])[g]
    return best,nn/np.linalg.norm(nn,axis=1)[:,None]

def columns(R,n):
    """n columns of the closed rings R (rings, columns, 3): the points of the others lie nearest to the straight line between their neighbours (sum of squares, dynamic programming)."""
    m=R.shape[1]; cost=np.zeros((m,m)); best=(1e18,None)
    for i in range(m):
        for l in range(2,m):
            a,u=R[:,i,None],(R[:,(i+l)%m]-R[:,i])[:,None]; q=R[:,(i+np.arange(1,l))%m]-a; t=np.clip((q*u).sum(2)/np.maximum((u*u).sum(2),1e-9),0,1); cost[i,l]=((q-t[...,None]*u)**2).sum()
    for s in range(m//n+3):
        D=np.full((n+1,m+1),1e18); B=np.zeros((n+1,m+1),int); D[0,0]=0
        for k in range(1,n+1):
            for j in range(k,m+1): i=np.arange(k-1,j); i=i[j-i<m]; v=D[k-1,i]+cost[(s+i)%m,j-i]; b=v.argmin(); D[k,j]=v[b]; B[k,j]=i[b]
        if D[n,m]<best[0]:
            j=m; w=[]
            for k in range(n,0,-1): j=B[k,j]; w.append((s+j)%m)
            best=(D[n,m],sorted(w))
    return best[1],(best[0]/(R.shape[0]*m))**.5

def lighter(P,T,sole,col,upper,cols,rings,shown):
    """sole: number of the first point of the sole, whose rings have col columns. upper: triangles of the upper. cols: columns of the sole. rings: the rings of the sole that stay; shown: the ones that make its outline."""
    import pymeshlab as ml
    N=np.r_[smooth(P[:sole],T[T[:,0]<sole]),smooth(P[sole:],T[T[:,0]>=sole]-sole)]; t=T[T[:,0]<sole]
    s=ml.MeshSet(); s.add_mesh(ml.Mesh(P[:sole],t)); s.meshing_decimation_quadric_edge_collapse(targetfacenum=upper,preserveboundary=True,boundaryweight=3.,preservenormal=True,optimalplacement=True,qualitythr=.4); A,F=s.current_mesh().vertex_matrix(),s.current_mesh().face_matrix()
    off,NA=closest(A,P,t,N); R,M=P[sole:].reshape(-1,col,3),N[sole:].reshape(-1,col,3); c,rms=columns(R[shown],cols); B,NB=[x[rings][:,c].reshape(-1,3) for x in (R,M)]
    q=np.arange(len(B)).reshape(-1,cols)+len(A); a,b,e,f=q[:-1],np.roll(q,-1,1)[:-1],q[1:],np.roll(q,-1,1)[1:]; G=np.r_[np.stack([a,b,e],-1).reshape(-1,3),np.stack([b,f,e],-1).reshape(-1,3)]
    print('lighter: points',len(A)+len(B),'triangles',len(F)+len(G),'| upper from the full boot, most %.2f mm | outline of the sole, rms %.2f mm'%(off.max(),rms))
    return np.r_[A,B],np.r_[F,G],np.r_[NA,NB],np.r_[np.zeros(len(A),int),np.ones(len(B),int)]
