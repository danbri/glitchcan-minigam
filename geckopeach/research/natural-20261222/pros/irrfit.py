import json,subprocess,pickle,numpy as np,sys
sys.path.insert(0,'/home/user/wt-pros/geckopeach/research/natural-20261222/pros')
from pdata import *
F=json.load(open('feats.json'));P=pickle.load(open('targets.pkl','rb'));R=pickle.load(open('jit.pkl','rb'));I=sorted({i for i,_ in R});VO=set('B D G DX V DH Z ZH JH M N NG L R W Y'.split())
K=[]
for i in I:
    f=F[i];t=P[i]['t'];T=[anchors(*rime(s,f['ph'],t)).tolist() for s in f['syl']];K.append(dict(phones=[dict(p=p['p'],t0=a[0],t1=a[1]) for p,a in zip(f['ph'],t.tolist())],knots=[[a,b] for x,y in zip(T,P[i]['y'].tolist()) for a,b in zip(x,y)],dur=t[-1,1]+.05))
json.dump(K,open('irrin.json','w'))
H=5;Z={}
def det(l):
    n=len(l);W=2*H+1
    if n not in Z:
        A=np.zeros((n,n))
        for k in range(n): a=max(0,min(k-H,n-W));z=np.arange(a,a+W)-k;X=np.stack([z*0+1.,z,z*z],1);A[k,a:a+W]=np.linalg.pinv(X)[0]
        Z[n]=np.eye(n)-A
    return Z[n]@l
cl=lambda v:np.clip(v,-.03,.03)
def stats(L):
    E=[det(l) for l in L if len(l)>=14];e=np.concatenate(E);mid=np.concatenate([q[6:-6] for q in E]);c=np.mean(np.concatenate([cl(q)**2 for q in E]));o=[100*np.median(abs(mid)),100*np.percentile(abs(mid),90),100*cl(e).std()]
    o+=[np.mean(np.concatenate([cl(q[:-l])*cl(q[l:]) for q in E]))/c for l in range(1,6)]+[100*np.median([abs(q[k]) for q in E]) for k in (0,2,4,-1,-3,-5)]+[np.std([np.log(np.median(abs(q[6:-6]))+1e-5) for q in E if len(q)>24])];return np.array(o)
nm='med p90 sdclip ac1 ac2 ac3 ac4 ac5 st0 st2 st4 end0 end2 end4 runsd'.split()
real=stats([np.log(r[:,1]) for _,r in R]);SC=np.array([.05,.2,.08]+[.05]*5+[.4,.3,.2,.3,.2,.2,.1])
def sim(L):
    json.dump(L,open('irrset.json','w'));subprocess.run(['node','irr.mjs'],check=True);O=json.load(open('irrout.json'));S=[]
    for o in O:
        l=[]
        for k,g in zip(K,o):
            g=np.array(g);d=np.log(np.diff(g));t=g[:-1];v=np.zeros(len(t),bool)
            for p in k['phones']:
                if p['p'][0] in 'AEIOU' or p['p'] in VO: v|=(t>=p['t0'])&(t<p['t1'])
            a=np.flatnonzero(np.diff(np.r_[0,v,0]));l+=[d[x:y] for x,y in zip(a[::2],a[1::2])]
        S.append(stats(l))
    return S
if __name__=='__main__':
    print(' '*8+' '.join('%6s'%n for n in nm));pr=lambda n,v:print('%-8s'%n+' '.join('%6.2f'%q for q in v),flush=True);pr('real',real)
    zero=dict(walk=0,white=0,keep=.98,run=0,start=0,nStart=2,end=0,nEnd=2);rules=dict(zero,white=.0035);s=sim([zero,rules]);pr('none',s[0]);pr('rules',s[1])
    rng=np.random.default_rng(0);x=np.array([np.log(.004),np.log(.002),.95,.4,1.,2.,1.,2.]);sg=np.array([.4,.5,.03,.2,.8,.8,.8,.8])
    mk=lambda x:dict(walk=float(np.exp(x[0])),white=float(np.exp(x[1])),keep=float(np.clip(x[2],.5,1)),run=float(max(0,x[3])),start=float(max(0,x[4])),nStart=float(max(.5,x[5])),end=float(max(0,x[6])),nEnd=float(max(.5,x[7])))
    c=lambda s:float((np.minimum(np.abs((s-real)/SC),4)**2).sum())
    for it in range(12):  # cross-entropy search
        X=x+sg*rng.normal(size=(24,8));X[0]=x;S=sim([mk(q) for q in X]);C=np.array([c(s) for s in S]);o=np.argsort(C)[:6];x=X[o].mean(0);sg=X[o].std(0)*1.1+.02*np.abs(x)+1e-3;print(it,round(C.min(),2),{k:round(v,4) for k,v in mk(x).items()},flush=True)
    b=mk(X[o[0]]);pr('model',S[o[0]]);json.dump(b,open('irr.json','w'));print(b)
