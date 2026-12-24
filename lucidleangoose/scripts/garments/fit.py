"""Fits the clothes of Ana to her body: python3 fit.py [pose,pose]. Reads mesh.json and rest.json, writes U.npy (movement of each point, mm), live.npy, share.npy (belt bone, thousandths; 65535: not drawn). About 3 minutes. Poses: only for a test, see the garments skill."""
from lib import *
from panel import panel
import scipy.sparse as sp, time
from scipy.sparse.linalg import splu
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
D,full,noarm,names=load('rest.json'); m=mesh(); P=m['pos']*1000; T=m['tri']; n=len(P); part=m['part']; arm=np.r_[m['arm'],np.zeros(n-len(m['arm']))]
key=np.c_[np.round(P*20).astype(np.int64),part]; _,first,cl=np.unique(key,axis=0,return_index=True,return_inverse=True); cl=cl.ravel(); N=len(first); Q=P[first]; pt=part[first]; use=np.zeros(N,bool); use[cl[T.ravel()]]=1
A=np.zeros(N); np.maximum.at(A,cl,arm); A=np.where((np.abs(Q[:,2])>172)&(Q[:,1]<1200),1.,A)
st=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); y=Q[:,1]; SOLE=20
gone=np.zeros(N,bool); pt0=panel(P,T,part); gone[cl[T[pt0]].ravel()]=1; rest=np.setdiff1d(np.where(use[cl[T[:,0]]])[0],pt0); seam=np.zeros(N,bool); seam[cl[T[rest]].ravel()]=1; gone&=~seam
head=gone|(y>1530)
ease=np.zeros(N); s=pt==3; ease[s]=(5+0*y+4*st(600,480,y))[s]; ROOM=ease+4+0*y   # trousers, seat to knee: room on the tape 40 to 50 mm, our choice, not a checked pattern
s=pt==2; ease[s]=np.where(A>.5,10-6*st(1100,1080,y)-5*st(1200,1290,y),np.where(y<1105,10.,np.where(y<1150,5.,14-3*st(1220,1300,y)-6*st(1330,1400,y)-2*st(1430,1460,y))))[s]
ease[pt==4]=8; ease[pt==5]=4; skin=pt==1; live=use&~head
te=np.concatenate([cl[T[:,[0,1]]],cl[T[:,[1,2]]],cl[T[:,[2,0]]]]); _,lab=connected_components(sp.coo_matrix((np.ones(len(te)),(te[:,0],te[:,1])),(N,N)))
size=np.bincount(lab); loose=size[lab]<2000   # sewn pieces: cuffs, belt, hems, loops, shoes
idx=np.where(live)[0]; tr=cKDTree(Q[idx]); dd,j=tr.query(Q[idx],k=9,distance_upper_bound=25)
a=np.repeat(idx,8); b=j[:,1:].ravel(); ok=b<len(idx); a=a[ok]; b=idx[b[ok]]; ok=((A[a]>.5)==(A[b]>.5))&((pt[a]==5)==(pt[b]==5)); e=np.concatenate([te,np.c_[a[ok],b[ok]]]); e=e[(e[:,0]!=e[:,1])&live[e].all(1)]; e=np.unique(np.sort(e,1),axis=0)
ln=np.linalg.norm(Q[e[:,0]]-Q[e[:,1]],axis=1); collar=(pt==2)&(y>1430); firm=(loose&(pt!=5))|collar; w=1/np.maximum(ln,2.); stiff=np.where(firm,25.,1.); g_=(pt==2)&(A<.5)&~firm; stiff[g_]=(1+24*st(1330,1430,y))[g_]; w*=np.where(ln<14,np.minimum(stiff[e[:,0]],stiff[e[:,1]]),1)   # below the collar the stiffness falls off slowly, or the collar parts from the shoulder
def lap(W): L=sp.coo_matrix((np.r_[-W,-W],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(N,N)).tocsr(); return L+sp.diags(-np.asarray(L.sum(1)).ravel())
K=lap(w); Mi=sp.diags(1/np.maximum(K.diagonal(),1e-3)); S=K+30*(K@Mi@K)
hold=np.where(live,2e-4,1e6); hold=np.where(skin,1e3*st(890,860,y)+2e-4,hold)
def sdf(p): return np.where(A>.5,full(p)[0],noarm(p)[0])
def grad(p,h=.5):
    g=np.stack([sdf(p+h*np.eye(3)[k])-sdf(p-h*np.eye(3)[k]) for k in range(3)],1); return g/np.maximum(np.linalg.norm(g,axis=1),1e-6)[:,None]
between=(pt==3)&(np.abs(Q[:,2])<26)&(y<870)&(y>560); nn=m['nor'][first]; inner=(pt==5)&((nn*np.stack([0*y,y-60,np.sign(Q[:,2])*0],1)).sum(1)*0>0)
gs=grad(Q+0); inner|=(pt==5)&((nn*gs).sum(1)<0); print('inner faces of the shoes',inner.sum(),'of',(pt==5).sum(),'between the thighs',between.sum())
sh=pt==5; sg=np.sign(Q[:,2]); U0=np.zeros((N,3)); U0[sh,0]=(-76+(Q[:,0]+71)*272/231-Q[:,0])[sh]; U0[sh,2]=(sg*(91+(np.abs(Q[:,2])-81.5)*1.09)-Q[:,2])[sh]; U=U0.copy(); crotch=0*y; pit=(pt==2)*np.exp(-((y-1295)/40)**2)*np.exp(-((np.abs(Q[:,2])-165)/30)**2); crotch=np.maximum(crotch,pit); up=np.where(pt==5,.5,.6*(1-st(1325,1375,y))*(1-crotch)+.004); hz=hold+np.where(between,.3,0); HH=np.stack([hold,hold+np.where(live,up,0),hz],1).ravel(); PROX=.02; pull=((sp.kron(S,sp.eye(3))+sp.diags(HH))@U0.ravel()).reshape(N,3); base=(sp.kron(S,sp.eye(3))+sp.diags(HH+PROX)).tocsc(); t0=time.time(); I=np.arange(3*N).reshape(N,3); rows=np.repeat(I,3,axis=1).ravel(); cols=np.tile(I,(1,3)).ravel()
low=(pt==5)&(Q[:,1]<SOLE)   # the sole: only its outline must be wider than the foot
bare=skin&(y>870)&(np.abs(Q[:,2])>150)
# the same garment in other poses: contact there, brought back to the rest shape by the bones of each point. Deeper than CAP: between two parts that press on each other, no garment can be outside both.
CAP,SOFT=30.,4.; Bn=m['bone'][first].astype(int); Wt=m['wt'][first]; others=[]
for name in (sys.argv[1].split(',') if len(sys.argv)>1 else []):
    J=json.load(open('pose-%s.json'%name)); open('tmp-fit.json','w').write(json.dumps(J['shapes'])); _,fu,na,_=load('tmp-fit.json'); M=(np.array(J['M']).reshape(-1,3,4)[Bn]*Wt[:,:,None,None]).sum(1); others.append((name,fu,na,M))
def posed(o,q):
    _,fu,na,M=o; X=np.einsum('nij,nj->ni',M[:,:,:3],q)+M[:,:,3]*1000; F=lambda p: np.where(A>.5,fu(p)[0],na(p)[0]); f=F(X); near=np.where(live&~skin&(pt!=5)&(f<6))[0]; gg=np.zeros((N,3))
    for k in range(3): gg[:,k]=F(X+.5*np.eye(3)[k])-F(X-.5*np.eye(3)[k])
    gg/=np.maximum(np.linalg.norm(gg,axis=1),1e-6)[:,None]; return f,np.einsum('nij,ni->nj',M[:,:,:3],gg)
for it in range(8):
    q=Q+U; f=sdf(q); g2=grad(q); g=g2 if it==0 else .5*g+.5*g2; g/=np.maximum(np.linalg.norm(g,axis=1),1e-6)[:,None]; g[low,1]=0; l=np.linalg.norm(g,axis=1); g/=np.maximum(l,1e-6)[:,None]; g[low&(l<.35)]=0
    act=live&~between&~inner&((~skin&(f<ease+.3))|bare); wide=live&(pt==3)&(y>560)&(y<1010)&~between&(f>ROOM); k=np.where(act,20.,np.where(wide,1.5,0.)); goal=np.where(wide,ROOM,ease); G=(k[:,None,None]*g[:,:,None]*g[:,None,:]).ravel(); nz=G!=0; extra=np.zeros((N,3)); more=np.zeros((N,3,3))
    for o in others:
        fp,gp=posed(o,q); on=live&~skin&(pt!=5)&~between&(fp<3)&(fp>-CAP); kp=np.where(on,SOFT,0.); more+=kp[:,None,None]*gp[:,:,None]*gp[:,None,:]; extra+=(kp*((gp*U).sum(1)+3-fp))[:,None]*gp
    G=G+more.ravel(); nz=G!=0
    H=base+sp.coo_matrix((G[nz],(rows[nz],cols[nz])),(3*N,3*N)).tocsc(); r=(k*((g*U).sum(1)+goal-f))[:,None]*g+PROX*U+pull+extra; U=splu(H).solve(r.ravel()).reshape(N,3); f=sdf(Q+U)
    c=live&~skin&~low&~between&~inner; print(it,'inside %.2f %%'%(100*(f[c]<0).mean()),'deepest %.1f'%f[c].min(),'less than ease-2: %.1f %%'%(100*(f[c]<ease[c]-2).mean()),'moved most %.0f'%np.linalg.norm(U,axis=1).max(),'%.0f s'%(time.time()-t0),flush=True)
belt=np.where(pt==4,1.,0.); s=(pt==2)&(A<.5)&(np.abs(Q[:,2])<172); belt[s]=(st(1060,1095,y)*(1-st(1155,1215,y)))[s]; s=pt==3; belt[s]=st(1050,1085,y)[s]; sh_=np.round(1000*belt).astype('<u2')[cl]; dropped=np.zeros(n,bool); dropped[T[pt0].ravel()]=1; sh_[dropped]=65535; np.save('share.npy',sh_)
np.save('U.npy',U[cl]); np.save('live.npy',live[cl]); f=sdf(Q+U)
for k,nm in NAMES.items():
    s=live&(pt==k)&~low&~between&~inner; s&=bare if k==1 else True; z=np.linalg.norm(U,axis=1)[s]; print(nm,'inside %.1f %%'%(100*(f[s]<0).mean()),'deepest %.1f'%f[s].min(),'moved mean %.1f most %.1f'%(z.mean(),z.max()),'worst at',Q[s][f[s].argmin()].round())
l0=np.linalg.norm(P[T[:,0]]-P[T[:,1]],axis=1); V=(Q+U)[cl]; l1=np.linalg.norm(V[T[:,0]]-V[T[:,1]],axis=1); r=l1/np.maximum(l0,.3)
for nm,s in (('firm pieces',firm&live),('shirt',live&(pt==2)&~firm),('trousers',live&(pt==3)&~firm),('shoes',pt==5)): q=r[s[cl[T]].all(1)]; print(nm,'length of an edge, new/old, 1/50/99 %:',np.percentile(q,[1,50,99]).round(2))

for q in (1,2,3,4,5): z=(pt==q)&live; print(NAMES[q],'up and down: most %.0f, 99 %% %.0f'%(np.abs(U[z,1]).max(),np.percentile(np.abs(U[z,1]),99)))

bad=live&~skin&~low&~between&~inner&(f<-1); 
for k in np.where(bad)[0][np.argsort(f[bad])][::max(1,bad.sum()//25)]: print(NAMES[pt[k]],Q[k].round(),(Q+U)[k].round(),'%.1f'%f[k],'arm %.1f'%A[k])
