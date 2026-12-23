"""A flat low shoe from the foot of the body: python3 shoes.py <out.npz>. Upper: the foot, with the spaces between the toes closed, plus the leather. Sole: the outline of the upper, wider by a welt, as thick as a real one (the foot of the solver
stands on the floor, so the sole lies inside the place of the foot; the foot is not drawn there)."""
import sys
from lib import *
from scipy.ndimage import distance_transform_edt as edt, map_coordinates, gaussian_filter
SOLE, WELT, LEATHER, TOP, COL, ROW, H = 16., 2.5, 4., 118., 44, 22, 2.
D,full,noarm,names=load('rest.json')
lo=np.array([-115.,-24.,-10.]); hi=np.array([235.,160.,170.]); ax=[np.arange(a,b,H) for a,b in zip(lo,hi)]; g=np.stack(np.meshgrid(*ax,indexing='ij'),-1); v=noarm(g.reshape(-1,3))[0].reshape(g.shape[:3])
inside=v<0; Y=g[...,1]
def signed(b): return (edt(~b)-edt(b))*H
big=signed(inside)<14; shut=signed(big)+14                     # out by 14 mm and in again: closes the toes
shut=np.where(v<shut,v,shut); shut=gaussian_filter(shut,1.2); upper=shut-LEATHER
flat=(upper<0)&(Y>0)&(Y<34); plan=flat.any(1); q=gaussian_filter((edt(~plan)-edt(plan))*H,2.); sole=np.maximum(q[:,None,:]-WELT,np.abs(Y-SOLE/2)-SOLE/2)
def at(F,p): return map_coordinates(F,((p-lo)/H).T,order=1,mode='nearest')
C=np.array([2.,27.,0.]); ankle=g[(np.abs(Y-TOP)<1.1)&inside]; C[2]=g[flat][:,2].mean()
def ray(F,d,o=C):
    s=np.zeros(len(d)); t=np.arange(0,240,1.); V=np.stack([at(F,o+d*k) for k in t],1); out=V>0; i=out.argmax(1); i[~out.any(1)]=len(t)-1; k=np.arange(len(d)); a=V[k,np.maximum(i-1,0)]; b=V[k,i]; return t[i]-1*np.clip(b/np.maximum(b-a,1e-6),0,1)
P=[]; N_=[]; col=[]; tri=[]; base=0
def patch(p,colour,flip=False):
    global base
    r,c=p.shape[:2]; q=np.arange(r*c).reshape(r,c)+base
    for i in range(r-1):
        for j in range(c):
            a,b,e,f=q[i,j],q[i,(j+1)%c],q[i+1,j],q[i+1,(j+1)%c]; tri.extend([(a,b,e),(b,f,e)] if flip else [(a,e,b),(b,e,f)])
    P.append(p.reshape(-1,3)); col.append(np.broadcast_to(colour,(r*c,3))); base+=r*c
th=np.arange(COL)*2*np.pi/COL; dirs=np.stack([np.cos(th)*2.0,0*th,np.sin(th)],1)
# upper: from the edge of the sole to the top. The height of each row is a share of the way along the ray fan.
mid=np.array([ankle[:,0].mean(),TOP,ankle[:,2].mean()]); d0=np.stack([np.cos(th),0*th,np.sin(th)],1); rt=ray(upper,d0,mid); topring=mid+d0*rt[:,None]
rows=[]; low=dirs/np.linalg.norm(dirs,axis=1)[:,None]; o=np.array([C[0],SOLE-1,C[2]]); r0=ray(upper,low,o); bottom=o+low*r0[:,None]
e0=bottom-C; e1=topring-C; e0/=np.linalg.norm(e0,axis=1)[:,None]; e1/=np.linalg.norm(e1,axis=1)[:,None]
ang=np.arccos(np.clip((e0*e1).sum(1),-1,1))
fine=[]; 
for k in np.linspace(0,1,160):
    w=(np.sin((1-k)*ang)[:,None]*e0+np.sin(k*ang)[:,None]*e1)/np.sin(ang)[:,None]; fine.append(C+w*ray(upper,w)[:,None])
fine=np.array(fine); L=np.r_[np.zeros((1,COL)),np.cumsum(np.linalg.norm(np.diff(fine,axis=0),axis=2),axis=0)]; up=np.zeros((ROW,COL,3))
for j in range(COL): 
    for k in range(3): up[:,j,k]=np.interp(np.linspace(0,L[-1,j],ROW),L[:,j],fine[:,j,k])
for _ in range(3): s=(np.roll(up,1,1)+np.roll(up,-1,1)+2*up)/4; up[1:]=.5*up[1:]+.5*s[1:]
LE=np.array([.030,.017,.012]); SO=np.array([.013,.010,.009])
lip=up[-1]; inn=lip+(mid-lip)*.05; inn[:,1]=lip[:,1]-9; patch(np.concatenate([up,(lip+[0,1.2,0]+(mid-lip)*.02)[None],inn[None]]),LE)
fan=np.array([o*[1,0,1]+[0,SOLE/2,0]]); r1=ray(sole,low,np.array([C[0],SOLE/2,C[2]])); ed=np.array([C[0],0,C[2]])+low*r1[:,None]; inn=(bottom-ed*1.)*[1,0,1]
def ring(y,k): p=ed+(np.array([C[0],0,C[2]])-ed)*0; w=ed-np.array([C[0],0,C[2]]); l=np.linalg.norm(w,axis=1)[:,None]; p=np.array([C[0],0,C[2]])+w*(l-k)/l; p[:,1]=y; return p
patch(np.array([ring(SOLE+1.,WELT+3.5),ring(SOLE,WELT*.5),ring(SOLE-1.2,0),ring(SOLE*.5,0),ring(1.2,.3),ring(0.,1.8),ring(0.,30.),*[np.broadcast_to([C[0],0,C[2]],(COL,3))]]),SO,True)
P=np.concatenate(P); col=np.concatenate(col); T=np.array(tri)
n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); vol=(P[T[:,0]]*n).sum()/6
# outside check of each patch by its own normals
c=(P[T].mean(1)-np.array([C[0],40,C[2]])); print('points',len(P),'triangles',len(T),'box',P.min(0).round(),P.max(0).round(),'normals out %.2f'%((n*c).sum(1)>0).mean())
f=noarm(P)[0]; k=np.arange(len(P))<ROW*COL; print('upper: least distance to the foot %.1f mm above the sole'%f[k&(P[:,1]>SOLE)].min())
np.savez(sys.argv[1] if len(sys.argv)>1 else 'shoe.npz',P=P,T=T,C=col)
