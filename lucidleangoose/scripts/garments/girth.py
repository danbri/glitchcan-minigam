"""Girths of the fitted clothes and their room over the skin, mm, at rest, as a tape lies (convex hull of a level cut)."""
from lib import *
from scipy.spatial import ConvexHull
m=mesh(); P=m['pos']*1000; U=np.load('U.npy').copy(); U[~np.load('live.npy')]=0; T=m['tri']; part=m['part']; n=len(P); arm=np.r_[m['arm'],np.zeros(n-len(m['arm']))]; D,full,noarm,_=load('rest.json')
def cut(X,sel,y):
    t=T[sel]; s=X[t][:,:,1]-y; q=[]
    for i,j in ((0,1),(1,2),(2,0)):
        k=s[:,i]*s[:,j]<0; f=(s[k,i]/(s[k,i]-s[k,j]))[:,None]; q.append((X[t[k,i]]*(1-f)+X[t[k,j]]*f)[:,[0,2]])
    q=np.concatenate(q); return ConvexHull(q).area
def skin(y,z0,F,far):
    a=np.arange(180)*np.pi/90; r=np.arange(5,far,1.); d=np.stack([np.cos(a),np.sin(a)],1); p=d[:,None]*r[None,:,None]; v=F(np.stack([p[...,0],0*p[...,0]+y,p[...,1]+z0],-1).reshape(-1,3))[0].reshape(180,-1); i=(v>0).argmax(1); return ConvexHull(d*r[i][:,None]).area
zc=P[T][:,:,2].mean(1); ar=arm[T].mean(1); pt=part[T[:,0]]
print('place        skin  before  after  room')
for nm,y,k,z0,far in (('chest',1262,2,0,230),('waist',1160,2,0,230),('hip, trousers',935,3,0,260),('thigh',770,3,88,130),('knee',510,3,86,95),('calf',370,3,82,95)):
    sel=(pt==k)&((ar<.3) if k==2 else True)&((zc>0) if z0 else True); b=skin(y,z0,noarm,far); print('%-14s %4.0f %6.0f %6.0f %5.0f'%(nm,b,cut(P,sel,y),cut(P+U,sel,y),cut(P+U,sel,y)-b))
for nm,y in (('upper arm',1235),('forearm at cuff',1040)):
    sel=(pt==2)&(np.abs(zc)>172)&(zc>0)&(ar>.3 if y>1200 else True); 
    a=np.arange(90)*np.pi/45; r=np.arange(5,90,1.); d=np.stack([np.cos(a),np.sin(a)],1); p=d[:,None]*r[None,:,None]; c=(-15,212 if y>1200 else 228); v=full(np.stack([p[...,0]+c[0],0*p[...,0]+y,p[...,1]+c[1]],-1).reshape(-1,3))[0].reshape(90,-1); b=ConvexHull(d*r[(v>0).argmax(1)][:,None]).area; print('%-14s %4.0f %6.0f %6.0f %5.0f'%(nm,b,cut(P,sel,y),cut(P+U,sel,y),cut(P+U,sel,y)-b))
