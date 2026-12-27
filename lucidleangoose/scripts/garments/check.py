"""How much of the clothes is inside the body, in some poses: python3 check.py pose,pose. Between two parts of the body that press (an arm on the trunk, thigh on belly) a point counts as inside only if it is deeper than in the middle: reported apart."""
from lib import *
import tempfile, os
m=mesh(); P=m['pos']; U=np.load('U.npy')*1.; U[~np.load('live.npy')]=0; n=len(P); S=np.load('share.npy').astype(float); out=S>1000; S[out]=0; S=S[:,None,None]/1000; part=m['part']; used=np.zeros(n,bool); used[m['tri'].ravel()]=1; arm=np.r_[m['arm'],np.zeros(n-len(m['arm']))]; arm=np.where((abs(P[:,2])>.172)&(P[:,1]<1.2),1,arm); B=m['bone'].astype(int); W=m['wt']
use=used&~out&(P[:,1]<1.47)&(part>1)&(part<5)&~((part==3)&(abs(P[:,2])<.026)&(P[:,1]<.87)); print('pose      | '+' | '.join('%-28s'%q for q in ('shirt before -> after','trousers','belt')))
for pose in sys.argv[1].split(','):
    J=json.load(open('pose-%s.json'%pose)); M=np.array(J['M']).reshape(-1,3,4); open('tmp.json','w').write(json.dumps(J['shapes'])); D,full,noarm,_=load('tmp.json'); row=[]
    d=copy.deepcopy(D); r=[]
    for X in (P,P+U/1000):
        A=(M[B]*W[:,:,None,None]).sum(1); A=A if X is P else A*(1-S)+M[112]*S; q=(np.einsum('nij,nj->ni',A[:,:,:3],X)+A[:,:,3])*1000; f=np.where(arm>.5,full(q)[0],noarm(q)[0]); r.append(f)
    print('%-9s | '%pose+' | '.join('%4.1f %% %3.0f -> %4.1f %% %3.0f mm    '%tuple(v for f in r for v in (100*(f[use&(part==k)]<-1).mean(),max(0,-f[use&(part==k)].min()))) for k in (2,3,4)),flush=True)
    np.save('f-%s.npy'%pose,r[1])
