"""FEM of the soft layer. cm in, N, stiffness N/cm."""
import json,numpy as np,scipy.sparse as sp
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
g=lambda p,c,r: np.exp(-((p-np.array(c))**2).sum(-1)/(2*r*r))
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
class Face:
    def __init__(s,z,E=8.,mus='docs/studies/faces/muscles.json'):
        s.z=z; s.x=x=z['neutral'][:14062].copy(); F=z['F']; F=F[(F.max(1)<14062)]; s.quads=F
        q=F[F[:,3]>=0]; s.T=T=np.r_[F[:,:3],q[:,[0,2,3]]]; s.n=n=len(x)
        s.mirror=cKDTree(x).query(x*[-1,1,1])[1]
        a,b,c=x[T[:,0]],x[T[:,1]],x[T[:,2]]; N=np.cross(b-a,c-a); A=np.linalg.norm(N,axis=1); s.At=A/2; N=N/np.maximum(A,1e-12)[:,None]; s.Nt=N
        vn=np.zeros((n,3)); [np.add.at(vn,T[:,k],N*s.At[:,None]) for k in range(3)]; s.N=vn/np.maximum(np.linalg.norm(vn,axis=1),1e-12)[:,None]
        s.a=np.zeros(n); [np.add.at(s.a,T[:,k],s.At/3) for k in range(3)]
        s.inside=np.arange(n)>=11248; s.lipin=np.zeros(n,bool)
        # weight of the jaw: 1 where the soft tissue lies on the jaw bone
        y,X,Z=x[:,1],abs(x[:,0]),x[:,2]
        gum=(-3.55-.0*X)
        # line of the mouth goes back and up to the ear; below it is the jaw
        line=np.where(X<2.55,-3.38-.05*X,-3.5+(X-2.55)*.55); s.line=line
        soft=np.where(X<2.5,.02,.02+(X-2.5)*.42); jaw=step(-soft,soft,line-y)*step(3.6,5.6,Z+.0*y)
        neck=step(-7.6,-9.4,y+.10*(10.4-Z)) if False else 1-step(-11.6,-6.0,y+.22*(10-Z)) 
        s.jaw=jaw*(1-neck); s.neck=neck
        front=(Z>8.3)&(X<2.6)
        # tissue thickness h (cm) and tether: shear k_t = G/h, normal k_n
        cheek=g(np.c_[X,y],[4.3,-1.8],1.7); h=.45+.9*cheek+.5*g(np.c_[X,y],[1.0,-3.4],1.4)+.4*step(-7,-9,y)+.35*g(np.c_[X,y],[4.2,1.4],1.0)
        G=.05 # N/cm2 (0.5 kPa, loose tissue)
        lig=1+3.0*g(np.c_[X,y],[5.6,.9],.7)+2.*g(np.c_[X,y],[4.9,-5.9],.8)+2.0*step(6.9,8,X)*(y>0)+1.5*g(np.c_[X,y],[6.6,4.5],.9)
        cavity=1-.75*np.maximum(g(np.c_[X,y],[3.5,-3.2],1.5),g(np.c_[X,y],[0,-3.4],1.3))*(Z>6)
        nose=g(x,[0,1.6,11.5],1.1); nose=np.maximum(nose,.8*g(x,[0,-.3,12.5],.9))
        s.h=h; kt=G/h*lig*cavity*(1+9*nose); ear=(Z<5)&(X>6.2)&(y>-2.2)&(y<5.5); kt=np.where(ear,20*G,kt)
        brow=step(4.3,5.2,y)*step(4,6.5,Z)*(X<6.6); kt=kt*(1-.72*brow); kn=G/h*70*(.45+.55*cavity)*(1+3*nose); s.free=np.zeros(n)
        s.kt,s.kn=kt,kn
        d=np.linalg.norm((x-np.array([3.116,3.60,7.98]))*[1,1,1],axis=1); d2=np.linalg.norm(x-np.array([-3.116,3.60,7.98]),axis=1); lid=1-step(1.62,2.1,np.minimum(d,d2)); s.kt=s.kt*(1-.5*lid); s.kn=s.kn*(1+6*lid)
        s.kt=np.where(s.inside,np.where(np.arange(n)<13294,.5*G,40*G),s.kt); s.kn=np.where(s.inside,np.where(np.arange(n)<13294,3*G,40*G),s.kn)
        s.E=E; s.assemble(); s.m=json.load(open(mus))['muscles']
    def assemble(s):
        n,T=s.n,s.T; x=s.x; nu=.45; e1=x[T[:,1]]-x[T[:,0]]; l=np.linalg.norm(e1,axis=1); e1=e1/np.maximum(l,1e-9)[:,None]; e2=np.cross(s.Nt,e1)
        p2=x[T[:,2]]-x[T[:,0]]; x2=(p2*e1).sum(1); y2=(p2*e2).sum(1); ok=(s.At>1e-7)&(y2>1e-6)
        # gradient of the shape functions in the plane
        gr=np.zeros((len(T),3,2)); D=np.where(ok,l*y2,1); gr[:,0]=np.c_[-y2,x2-l]/D[:,None]; gr[:,1]=np.c_[y2,-x2]/D[:,None]; gr[:,2]=np.c_[0*l,l]/D[:,None]
        # strain [xx,yy,xy] = B u (9)
        B=np.zeros((len(T),3,9))
        for i in range(3):
            B[:,0,3*i:3*i+3]=gr[:,i,0,None]*e1; B[:,1,3*i:3*i+3]=gr[:,i,1,None]*e2; B[:,2,3*i:3*i+3]=gr[:,i,1,None]*e1+gr[:,i,0,None]*e2
        th=.25*(1+1.2*g(np.c_[abs(x[:,0]),x[:,1]],[1,-3.4],1.1)+3*g(np.c_[abs(x[:,0]),x[:,1],x[:,2]],[2.75,-3.45,10.0],.75))[T].mean(1); C=np.array([[1,nu,0],[nu,1,0],[0,0,(1-nu)/2]])*s.E/(1-nu**2)
        w=np.where(ok,s.At*th,0); K=np.einsum('t,tki,kl,tlj->tij',w,B,C,B); dof=(3*T[:,:,None]+np.arange(3)).reshape(len(T),9)
        I=np.repeat(dof,9,1).ravel(); J=np.tile(dof,(1,9)).ravel(); K=sp.csc_matrix((K.ravel(),(I,J)),shape=(3*n,3*n))
        # areal strain at the points: div = P u
        d=B[:,0]+B[:,1]; rows=np.repeat(T.ravel(),9); cols=np.repeat(dof[:,None,:],3,1).reshape(-1); val=np.repeat((d*(np.where(ok,s.At,0)/3)[:,None])[:,None,:],3,1).reshape(-1); P=sp.csr_matrix((val,(rows,cols)),shape=(n,3*n)); P=sp.diags(1/np.maximum(s.a,1e-9))@P; s.div=P
        Nn=sp.csr_matrix((s.N.ravel(),(np.repeat(np.arange(n),3),np.arange(3*n))),shape=(n,3*n)); s.Nn=Nn
        # volume: normal movement w = -h div(tangential)
        kv=np.where(s.inside,0,s.kn*4)*s.a; V=Nn+sp.diags(.55*s.h)@P; K=K+V.T@sp.diags(kv)@V
        t=np.repeat(s.kt*s.a,3); K=K+sp.diags(t)+Nn.T@sp.diags((s.kn-s.kt)*s.a)@Nn
        # bending: smooth normal movement
        e=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[0,2]]],1),axis=0); W=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); L=sp.identity(n)-sp.diags(1/np.maximum(np.asarray(W.sum(1)).ravel(),1))@W; s.L=L; s.W=W; L3=sp.kron(L,sp.identity(3)).tocsr()
        K=K+L3.T@sp.diags(np.full(3*n,.25))@L3+sp.identity(3*n)*1e-6; s.K=K.tocsc(); s.lu=splu(s.K)
    def solve(s,f): return s.lu.solve(f.reshape(3*s.n,-1)).reshape(s.n,3,-1)
    def jawweight(s):
        # the same layer, one value: what share of the jaw's turn each point follows
        n=s.n; e=s.W.tocoo(); d=np.linalg.norm(s.x[e.row]-s.x[e.col],axis=1); w=sp.csr_matrix(((2.2+6*step(-3.5,-6,s.x[e.row,1])*step(9.5,6,-s.x[e.row,2]*-1)*0+5*(s.x[e.row,1]<-5.2)*(s.x[e.row,2]<8))/np.maximum(d,.03)*.035,(e.row,e.col)),shape=(n,n)); L=sp.diags(np.asarray(w.sum(1)).ravel())-w; k=np.where(s.inside,.4,.88/s.h)*s.a+1e-5
        return splu((L+sp.diags(k)).tocsc()).solve(k*s.jawall)
    def patch(s,pts,r,outer=True):
        w=np.zeros(s.n); P=np.array(pts,float)
        for p in P: w=np.maximum(w,np.exp(-((s.x-p)**2).sum(1)/(2*(r*.95)**2)))
        w=np.where(s.inside&(s.x[:,2]<8.6),0,w)*s.a; w[w<.01*w.max()]=0; return w/w.sum()
    def force(s,m):
        n=s.n; f=np.zeros((n,3))
        if 'skin' in m:
            w=s.patch(m['skin'],m['r']); d=np.array(m['bone'])-s.x; L=np.linalg.norm(d,axis=1)[:,None]; f=w[:,None]*d/L; s.anchor=np.array(m['bone'])
        elif 'belly' in m: w=s.patch(m['belly'],m['r']); f=w[:,None]*s.N
        elif 'ring' in m:
            R=m['ring']; t=np.radians(np.linspace(R['from'],R['to'],41)); c=np.array(R['c']); P=np.c_[c[0]+R['rx']*np.cos(t),c[1]+R['ry']*np.sin(t)]
            outer=np.where((~s.inside)&(s.x[:,2]>5)&(np.arange(n)<9409))[0]; ids=outer[cKDTree(s.x[outer,:2]).query(P)[1]]; C=np.r_[[R['anchor']],s.x[ids],[R['anchor']]]; f=s.cable(C,m['r'])
        elif 'lips' in m:
            f=s.lipring(m)
        return f
    def cable(s,C,r):
        """A line under tension 1 through points C: each inner point gets the sum of the two pulls; spread to the skin."""
        d=np.diff(C,axis=0); d/=np.maximum(np.linalg.norm(d,axis=1),1e-9)[:,None]; F=d[1:]-d[:-1]; f=np.zeros((s.n,3))
        for p,q in zip(C[1:-1],F): f+=s.patch([p],r)[:,None]*q
        return f
def lipring(s,m):

    # path of the fibres on the skin: from the midline of the upper lip round the corner to the midline of the lower lip (left half)
    if m['lips']=='outer': C=np.array([[0,-1.75,11.4],[.9,-1.75,11.2],[1.9,-2.2,10.7],[2.8,-2.85,10.1],[3.15,-3.5,9.8],[2.9,-4.3,9.9],[2.0,-4.85,10.4],[1.0,-5.1,10.9],[0,-5.15,11.1]])
    else: C=np.array([[0,-2.95,11.75],[.8,-2.95,11.6],[1.6,-3.1,11.0],[2.2,-3.35,10.5],[2.55,-3.5,10.15],[2.2,-3.7,10.4],[1.5,-3.8,10.9],[.8,-3.85,11.35],[0,-3.9,11.5]])
    t=np.linspace(0,1,len(C)); u=np.linspace(0,1,33); C=np.c_[[np.interp(u,t,C[:,i]) for i in range(3)]].T
    outer=np.where((~s.inside)&(np.arange(s.n)<9409)&(s.x[:,2]>8))[0]; C=s.x[outer[cKDTree(s.x[outer]).query(C)[1]]]; C[0,0]=C[-1,0]=0
    for _ in range(4): C[1:-1]=(C[:-2]+2*C[1:-1]+C[2:])/4
    d=np.diff(C,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; F=np.r_[[d[0]],d[1:]-d[:-1],[-d[-1]]]; f=np.zeros((s.n,3))
    for p,q in zip(C,F): f+=s.patch([p],m['r'])[:,None]*q
    if m['lips']=='outer':
        w=s.patch([[.5,-2.4,11.7],[1.2,-2.5,11.2],[.5,-4.2,11.4],[1.2,-4.1,11.0],[0,-2.4,11.8],[0,-4.3,11.5]],.6); w=w*(s.x[:,0]>-.05)
        f+=w[:,None]*np.array([-.10,.0,.9])  # the deep fibres and the incisive muscles push the lips forward (choice)
    return f
Face.lipring=lipring
