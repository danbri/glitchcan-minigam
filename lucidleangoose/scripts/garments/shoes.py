"""A plain low ankle boot from the foot of the body: python3 shoes.py <out.npz>. Upper: the foot with a firm toe box, plus the leather. Sole: edge 20 mm, heel step 12 mm, a groove where the upper meets it. The foot of the solver
stands on the floor, so the sole lies in the place of the foot; the foot is not drawn there."""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from lighter import lighter
from scipy.ndimage import distance_transform_edt as edt, map_coordinates, gaussian_filter, gaussian_filter1d
EDGE, STEP, WELT, LEATHER, TOP, COL, ROW, H, OPEN = 20., 12., 3.5, 4., 124., 64, 22, 2., 7.   # choices, mm
UPPER, COLS = 620, 36   # the boot in the file: triangles of the upper, columns of the sole
D,full,noarm,names=load('rest.json')
lo=np.array([-115.,-24.,-10.]); hi=np.array([245.,160.,170.]); ax=[np.arange(a,b,H) for a,b in zip(lo,hi)]; g=np.stack(np.meshgrid(*ax,indexing='ij'),-1); v=noarm(g.reshape(-1,3))[0].reshape(g.shape[:3])
inside=v<0; X,Y,Z=g[...,0],g[...,1],g[...,2]; st=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def signed(b): return (edt(~b)-edt(b))*H
big=signed(inside)<14; shut=signed(big)+14; shut=np.where(v<shut,v,shut)                    # closes the spaces between the toes
fore=inside&(Y<40)&(X>120); zt=Z[fore].mean(); xt=X[inside&(Y<40)].max(); half=np.ptp(Z[fore])/2
q=np.stack([(X-(xt-62))/64,(Y-10)/34,(Z-zt)/(half+0.)],-1); toe=((np.abs(q)**2.4).sum(-1)**(1/2.4)-1)*34                  # the firm toe
k=8.; hh=np.clip(.5+.5*(toe-shut)/k,0,1); shut=toe*(1-hh)+shut*hh-k*hh*(1-hh); shut=gaussian_filter(shut,1.4); upper=shut-LEATHER
plan=((upper<0)&(Y>4)&(Y<34)).any(1); plan=gaussian_filter((edt(~plan)-edt(plan))*H,2.5)
def at(F,p,l=lo): return map_coordinates(F,((p-l)/H).T,order=1,mode='nearest')
flat=(upper<0)&(Y>0)&(Y<34); C=np.array([(X[flat].min()+X[flat].max())/2,30.,0.]); C[2]=Z[flat].mean(); ank=inside&(np.abs(Y-TOP)<1.1); mid=np.array([X[ank].mean(),TOP,Z[ank].mean()])
def ray(F,d,o,n=260):
    t=np.arange(0,n,1.); V=np.stack([F(o+d*k) for k in t],1); out=V>0; i=out.argmax(1); i[~out.any(1)]=n-1; j=np.arange(len(d)); a=V[j,np.maximum(i-1,0)]; b=V[j,i]; return t[i]-np.clip(b/np.maximum(b-a,1e-6),0,1)
up_=lambda p: at(upper,p); lo2=lo[[0,2]]; pl=lambda p: map_coordinates(plan,((p[:,[0,2]]-lo2)/H).T,order=1,mode='nearest')
x0,x1=X[flat].min(),X[flat].max(); top_of=lambda x: EDGE+STEP*(1-st(x0+70,x0+175,x)); BREAST=x0+72; under=lambda x: np.where(x<BREAST,0.,STEP*(1-st(BREAST+25,BREAST+85,x)))
P=[];N0=[];col=[];tri=[];base=0
def patch(p,colour,flip=False):
    global base
    r,c=p.shape[:2]; q=np.arange(r*c).reshape(r,c)+base
    for i in range(r-1):
        for j in range(c):
            a,b,e,f=q[i,j],q[i,(j+1)%c],q[i+1,j],q[i+1,(j+1)%c]; tri.extend([(a,b,e),(b,f,e)] if flip else [(a,e,b),(b,e,f)])
    P.append(p.reshape(-1,3)); col.append(np.broadcast_to(colour,(r*c,3))); base+=r*c
# columns: even steps along the outline of the sole, one pair at the heel breast
th=np.linspace(0,2*np.pi,721)[:-1]; d=np.stack([np.cos(th),0*th,np.sin(th)],1); o0=np.array([C[0],10.,C[2]]); e=o0+d*ray(pl,d,o0)[:,None]; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[e,e[:1]],axis=0),axis=1))]
a=np.interp(np.arange(COL)*L[-1]/COL,L,np.r_[th,2*np.pi]); d=np.stack([np.cos(a),0*a,np.sin(a)],1); out=o0+d*ray(pl,d,o0)[:,None]
ys=top_of(out[:,0]); low=np.stack([C[0]+0*a,ys-1,C[2]+0*a],1); bottom=low+d*ray(up_,d,low)[:,None]
da=np.c_[bottom[:,0]-mid[0],0*a,bottom[:,2]-mid[2]]; da/=np.linalg.norm(da,axis=1)[:,None]; topring=mid+da*ray(up_,da,mid)[:,None]
fine=[]; e0=bottom-C; e0/=np.linalg.norm(e0,axis=1)[:,None]                                      # the centre of the rays goes up into the ankle
for k in np.linspace(0,1,160): o=C+(mid-C)*k; w=e0*(1-k)+da*k; w/=np.linalg.norm(w,axis=1)[:,None]; fine.append(o+w*ray(up_,w,np.broadcast_to(o,w.shape))[:,None])
fine=np.array(fine); L=np.r_[np.zeros((1,COL)),np.cumsum(np.linalg.norm(np.diff(fine,axis=0),axis=2),axis=0)]; up=np.zeros((ROW,COL,3))
for j in range(COL):
    for k in range(3): up[:,j,k]=np.interp(np.linspace(0,L[-1,j],ROW),L[:,j],fine[:,j,k])
for _ in range(2): s=(np.roll(up,1,1)+np.roll(up,-1,1)+2*up)/4; up[1:-1]=.5*up[1:-1]+.5*s[1:-1]
w=(up-mid)*[1,0,1]; up+=w/np.linalg.norm(w,axis=2)[...,None]*(OPEN*st(72,TOP,up[...,1]))[...,None]              # room at the opening, for the leg of the suit
LE=np.array([.030,.017,.012]); SO=np.array([.013,.010,.009]); LINE=np.array([.012,.008,.006])
lip=up[-1]; cen=lip.mean(0); inn=lip+(cen-lip)*.10; inn[:,1]=lip[:,1]-12; groove=up[0]+(C-up[0])*[.03,0,.03]; groove[:,1]=ys-2
patch(np.concatenate([groove[None],up,(lip+[0,1.5,0]+(cen-lip)*.05)[None],inn[None]]),LE)
yb=under(out[:,0]); c0=np.array([C[0],0,C[2]])
def ring(y,k):
    w=(out-c0)*[1,0,1]; l=np.linalg.norm(w,axis=1)[:,None]; p=c0+w*(l+WELT-k)/l; p[:,1]=y; return p
patch(np.array([ring(ys-1,WELT+5),ring(ys+.5,WELT*.8),ring(ys,.8),ring(ys-1.5,0),ring((ys+yb)/2,.6),ring(yb+1.5,.6),ring(yb,2.),ring(yb,16.),ring(yb*0+5,40.)]),SO,True)
P=np.concatenate(P); col=np.concatenate(col); T=np.array(tri); f=noarm(P)[0]; k=(np.arange(len(P))<COL*(ROW+1))&(np.arange(len(P))>=COL)
print('points',len(P),'triangles',len(T),'box',P.min(0).round(),P.max(0).round(),'| upper to foot, least %.1f mm'%f[k].min(),'| ankle round: foot',int(np.linalg.norm(np.diff(np.r_[topring,topring[:1]],axis=0),axis=1).sum()))
full=P,T,col; n0=COL*(ROW+3); P,T,N,kind=lighter(P,T,n0,COL,UPPER,COLS,[0,2,3,5,6,7,8],[2,3,5,6])
r=np.random.default_rng(1).dirichlet([1,1,1],40); g=T[kind[T[:,0]]==0]; S=np.einsum('sk,tkc->tsc',r,P[g]).reshape(-1,3); S=S[(S[:,1]>48)&(S[:,1]<TOP-1)]; print('lighter: upper to foot, least %.1f mm, also inside its triangles, above the groove'%noarm(S)[0].min())
np.savez(sys.argv[1] if len(sys.argv)>1 else 'shoe.npz',P=P,T=T,N=N,kind=kind,full_P=full[0],full_T=full[1],full_C=full[2])
